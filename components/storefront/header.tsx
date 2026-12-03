"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, User, ShoppingBag, Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { useCart } from "./cart-context";
import type { TenantFeatures, TenantBranding } from "@/lib/types";
import { Tooltip } from "@/components/ui/tooltip";

type NavLink = { href: string; label: string };

// Links que dependen de una feature. Si la tienda no la tiene (tier bajo),
// el enlace no se muestra para no llevar a páginas vacías o bloqueadas.
type Pages = TenantBranding["pages"];

function buildLinks(features?: TenantFeatures, pages?: Pages) {
  // Páginas editoriales: solo si la tienda tiene las suyas.
  const has = (p: keyof Pages) => pages?.[p] ?? true;
  const catalog = features?.catalog ?? true;
  const subs = features?.subscriptions ?? true;
  const blog = features?.blog ?? true;

  const left: NavLink[] = [
    ...(catalog ? [{ href: "/catalogo", label: "Catálogo" }] : []),
    ...(subs ? [{ href: "/suscripciones", label: "Suscripciones" }] : []),
    ...(has("tiendas") ? [{ href: "/tiendas", label: "Tiendas" }] : []),
  ];

  // "Aprende" agrupa lo mismo que su columna del pie: guías y blog.
  const learn: NavLink[] = [
    { href: "/guias", label: "Guías de preparación" },
    ...(blog ? [{ href: "/blog", label: "Blog" }] : []),
  ];

  const mobile: MobileItem[] = [
    ...(catalog ? [{ href: "/catalogo", label: "Catálogo" }] : []),
    ...(subs ? [{ href: "/suscripciones", label: "Suscripciones" }] : []),
    ...(catalog ? [{ href: "/quiz", label: "Encuentra tu café" }] : []),
    { group: "Aprende", links: learn },
    ...(has("tiendas") ? [{ href: "/tiendas", label: "Tiendas" }] : []),
    ...(has("historia") ? [{ href: "/historia", label: "Nuestra historia" }] : []),
    ...(has("impacto") ? [{ href: "/impacto", label: "Impacto" }] : []),
    ...(has("mayoristas") ? [{ href: "/mayoristas", label: "Mayoristas" }] : []),
  ];

  return { left, learn, mobile };
}

type MobileItem = NavLink | { group: string; links: NavLink[] };

/**
 * "Aprende" en el menú de escritorio: se abre al pasar el mouse o con clic
 * (teclado y táctil), y se cierra con Esc, al hacer clic fuera o al navegar.
 */
function LearnMenu({
  links,
  isActive,
}: {
  links: NavLink[];
  isActive: (href: string) => boolean;
}) {
  const pathname = usePathname();
  // Se guarda en qué página se abrió: al navegar queda cerrado sin un efecto.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean | ((prev: boolean) => boolean)) =>
    setOpenAt((prev) => {
      const next = typeof v === "function" ? v(prev === pathname) : v;
      return next ? pathname : null;
    });
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Si el mouse ya lo abrió al pasar, el clic que sigue no debe cerrarlo.
  const openedByHover = useRef(false);
  const active = links.some((l) => isActive(l.href));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpenAt(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  return (
    <div
      ref={wrapper}
      className="relative"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        cancelClose();
        if (!open) openedByHover.current = true;
        setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        cancelClose();
        openedByHover.current = false;
        closeTimer.current = setTimeout(() => setOpen(false), 150);
      }}
      onBlur={(e) => {
        if (!wrapper.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="menu-aprende"
        onClick={() => {
          if (openedByHover.current) {
            openedByHover.current = false;
            setOpen(true);
            return;
          }
          setOpen((v) => !v);
        }}
        data-active={active}
        className="editorial-nav-link shrink-0 whitespace-nowrap text-foreground/85 font-medium cursor-pointer"
      >
        <span className="inline-flex items-center gap-1">
          Aprende
          <ChevronDown
            aria-hidden
            className={`size-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      {open && (
        <ul
          id="menu-aprende"
          className="absolute right-0 top-full z-40 mt-2 min-w-56 border border-line bg-background py-1.5 shadow-lg animate-in fade-in slide-in-from-top-1 duration-150"
        >
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                data-active={isActive(l.href)}
                aria-current={isActive(l.href) ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="editorial-select-row flex px-4 py-2.5 text-sm text-foreground"
              >
                <span>{l.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Header({
  brand,
  features,
  branding,
}: {
  brand?: string;
  features?: TenantFeatures;
  branding?: TenantBranding;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { count, open } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { left: LEFT_LINKS, learn: LEARN_LINKS, mobile: MOBILE_ITEMS } =
    buildLinks(features, branding?.pages);
  // Catálogo de solo lectura (STARTER): sin carrito. Cuentas de cliente: PRO+.
  const showCart = features?.checkout ?? true;
  const showAccount = features?.customerAccounts ?? true;

  const isLinkActive = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    router.push(q ? `/catalogo?q=${encodeURIComponent(q)}` : "/catalogo");
  };

  return (
    <header className="site-header border-b border-line bg-background/97 sticky top-0 z-30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 lg:py-5">
        {/* Mobile: hamburger | logo | cart  */}
        <div className="lg:hidden flex items-center justify-between gap-4">
          <Tooltip content="Abrir menú">
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú"
              className="text-foreground/80 hover:text-foreground"
            >
              <Menu className="size-5" />
            </button>
          </Tooltip>
          <Logo size={20} brand={brand} logoUrl={branding?.logoUrl} />
          {showCart ? (
            <Tooltip content={`Carrito (${count})`}>
              <button
                onClick={open}
                aria-label={`Carrito (${count})`}
                className="relative flex items-center gap-1.5 text-foreground/80 hover:text-foreground"
              >
                <ShoppingBag className="size-5" />
                {count > 0 && (
                  <span className="text-xs font-semibold tabular-nums">{count}</span>
                )}
              </button>
            </Tooltip>
          ) : (
            <span className="w-5" />
          )}
        </div>

        {/* Desktop: nav | logo | actions */}
        <div className="hidden lg:grid grid-cols-3 items-center gap-6">
          <nav className="flex items-center gap-2 text-sm">
            {LEFT_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                data-active={isLinkActive(l.href)}
                className="editorial-nav-link shrink-0 whitespace-nowrap text-foreground/85 font-medium"
              >
                <span>{l.label}</span>
              </Link>
            ))}
          </nav>
          <div className="flex justify-center">
            <Logo size={22} brand={brand} logoUrl={branding?.logoUrl} />
          </div>
          <div className="flex items-center justify-end gap-3 text-sm">
            <LearnMenu links={LEARN_LINKS} isActive={isLinkActive} />
            <Tooltip content="Buscar">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Buscar"
                className="p-1.5 text-foreground/80 hover:text-foreground transition-colors cursor-pointer"
              >
                <Search className="size-[18px]" />
              </button>
            </Tooltip>
            {showAccount && (
              <Tooltip content="Cuenta">
                <Link
                  href="/cuenta"
                  aria-label="Cuenta"
                  data-active={isLinkActive("/cuenta")}
                  className="editorial-nav-link p-1.5 text-foreground/80"
                >
                  <User className="size-[18px]" />
                </Link>
              </Tooltip>
            )}
            {showCart && (
              <Tooltip content={`Carrito (${count})`}>
                <button
                  onClick={open}
                  aria-label={`Carrito (${count})`}
                  className="editorial-nav-link relative flex items-center gap-1.5 text-foreground/80 cursor-pointer"
                >
                  <ShoppingBag className="size-[18px]" />
                  {count > 0 && (
                    <span className="text-xs font-semibold tabular-nums">{count}</span>
                  )}
                </button>
              </Tooltip>
            )}
          </div>
        </div>

        {/* Barra de búsqueda desplegable */}
        {searchOpen && (
          <form
            onSubmit={handleSearchSubmit}
            className="mt-4 pt-3 border-t border-border flex items-center gap-3"
          >
            <Search className="size-4 text-muted-foreground shrink-0" />
            <input
              type="search"
              aria-label="Buscar en la tienda"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar café por origen, nota de sabor (cacao, jazmín, panela) o accesorio…"
              autoFocus
              className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              className="editorial-select-row px-3 py-1 text-xs font-medium border border-foreground"
              data-active="true"
            >
              <span>Buscar</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Cerrar
            </button>
          </form>
        )}
      </div>

      {/* Mobile drawer menu */}
      {menuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-background"
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
        >
          <div className="flex items-center justify-between px-4 py-4 border-b border-border">
            <Logo size={20} brand={brand} logoUrl={branding?.logoUrl} />
            <Tooltip content="Cerrar menú">
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú"
                className="text-foreground/80 hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </Tooltip>
          </div>
          <nav className="px-4 py-6 divide-y divide-border">
            {(() => {
              let n = 0;
              const row = (l: NavLink, sub = false) => (
                <Link
                  key={l.href}
                  href={l.href}
                  data-active={isLinkActive(l.href)}
                  aria-current={isLinkActive(l.href) ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`editorial-select-row flex items-center justify-between py-3 text-base text-foreground ${sub ? "pl-7 pr-3" : "px-3"}`}
                >
                  <span>{l.label}</span>
                  <span className="text-xs tabular-nums opacity-60">
                    {String(++n).padStart(2, "0")}
                  </span>
                </Link>
              );
              return MOBILE_ITEMS.map((item) =>
                "group" in item ? (
                  <div key={item.group} role="group" aria-labelledby="menu-movil-aprende">
                    <p
                      id="menu-movil-aprende"
                      className="px-3 pt-4 pb-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                    >
                      {item.group}
                    </p>
                    {item.links.map((l) => row(l, true))}
                  </div>
                ) : (
                  row(item)
                ),
              );
            })()}
            {showAccount && (
              <Link
                href="/cuenta"
                data-active={isLinkActive("/cuenta")}
                onClick={() => setMenuOpen(false)}
                className="editorial-select-row mt-6 flex items-center justify-between px-3 py-3 text-base font-medium border border-border"
              >
                <span>
                  <User className="size-4 inline mr-2" />
                  Mi cuenta
                </span>
                <span className="text-xs uppercase tracking-wider opacity-70">Perfil</span>
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
