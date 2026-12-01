"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";

/** Una opción de filtro con cuántos productos de la pestaña actual la cumplen. */
export interface FilterOption {
  value: string;
  label: string;
  count: number;
  /** Aclaración corta bajo la etiqueta (el método de preparación de una molienda). */
  hint?: string | null;
}

/** Tramo de la escala de tueste: qué cajitas (1–9) cubre. */
export interface RoastOption extends FilterOption {
  min: number;
  max: number;
}

export const SORT_OPTIONS = [
  { value: "", label: "Recomendados" },
  { value: "precio-asc", label: "Menor precio" },
  { value: "precio-desc", label: "Mayor precio" },
] as const;

const FILTER_PARAMS = ["tipo", "tueste", "formato"];

/** Cambia un parámetro y conserva la pestaña, el orden y el otro filtro. */
function hrefWith(current: URLSearchParams, param: string, value: string | null) {
  const next = new URLSearchParams(current.toString());
  next.delete("pagina");
  next.delete("page");
  if (value) next.set(param, value);
  else next.delete(param);
  const qs = next.toString();
  return qs ? `/catalogo?${qs}` : "/catalogo";
}

function clearHref(current: URLSearchParams) {
  const next = new URLSearchParams(current.toString());
  for (const p of [...FILTER_PARAMS, "pagina", "page"]) next.delete(p);
  const qs = next.toString();
  return qs ? `/catalogo?${qs}` : "/catalogo";
}

/**
 * Guía de cata del catálogo. Tres preguntas que el comprador de café sí se hace,
 * cada una con un solo lugar donde responderse: qué café (mezcla, origen único,
 * descafeinado), qué tan tostado (la escala de 9 cajitas, la misma que lleva cada
 * ficha) y con qué molienda (las mismas palabras de la ficha). Sin menús ni hojas
 * aparte: un toque filtra, otro toque quita. En accesorios solo queda el orden.
 */
export function CatalogFilters({
  types,
  roasts,
  grinds,
  total,
}: {
  types: FilterOption[];
  roasts: RoastOption[];
  grinds: FilterOption[];
  total: number;
}) {
  const params = useSearchParams();
  const sort = params.get("orden") ?? "";
  const sortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label ?? "Recomendados";
  const anyActive = FILTER_PARAMS.some((p) => params.get(p));
  const showRoast = roasts.length > 0;
  // Un grupo con una sola opción no filtra nada: solo se muestra si hay entre qué elegir.
  const showType = types.length > 1 || types.some((t) => params.get("tipo") === t.value);
  const showGrind = grinds.length > 1 || grinds.some((g) => params.get("formato") === g.value);
  const anyGroup = showType || showRoast || showGrind;

  // En móvil los grupos van plegados tras una fila de botones; se abre uno a la vez y se
  // cierra al elegir. Desde `md` los tres están siempre a la vista.
  const [open, setOpen] = useState<GroupKey | null>(null);
  const baseId = useId();
  const groups: { key: GroupKey; label: string; show: boolean; picked: string | null }[] = [
    { key: "tipo", label: "Tipo", show: showType, picked: pickedLabel(types, params.get("tipo")) },
    { key: "tueste", label: "Tueste", show: showRoast, picked: pickedLabel(roasts, params.get("tueste")) },
    { key: "formato", label: "Molienda", show: showGrind, picked: pickedLabel(grinds, params.get("formato")) },
  ];
  const panel = (key: GroupKey) => ({
    id: `${baseId}-${key}`,
    // Elegir una opción (un enlace dentro) pliega el grupo en móvil.
    onClick: (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest("a")) setOpen(null);
    },
    className: `${open === key ? "block" : "hidden"} md:block min-w-0`,
  });

  return (
    <div className="mb-8 border-b border-border pb-4 md:mb-10 md:pb-6">
      {anyGroup && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar md:hidden">
          {groups
            .filter((g) => g.show)
            .map((g) => {
              const expanded = open === g.key;
              const active = g.picked != null;
              return (
                <button
                  key={g.key}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`${baseId}-${g.key}`}
                  onClick={() => setOpen(expanded ? null : g.key)}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : expanded
                        ? "border-foreground text-foreground"
                        : "border-border text-foreground"
                  }`}
                >
                  {active ? (
                    <>
                      <span className="sr-only">{g.label}: </span>
                      {g.picked}
                    </>
                  ) : (
                    g.label
                  )}
                  <ChevronDown
                    className={`size-3.5 transition-transform ${expanded ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>
              );
            })}
        </div>
      )}

      {anyGroup && (
        <div
          className={`flex-col gap-6 md:mt-0 md:flex lg:flex-row lg:flex-wrap lg:items-start lg:gap-x-14 lg:gap-y-6 ${
            open ? "mt-4 flex" : "hidden"
          }`}
        >
          {showType && (
            <div {...panel("tipo")}>
              <Chips legend="Tipo" param="tipo" options={types} params={params} />
            </div>
          )}
          {showRoast && (
            <div {...panel("tueste")}>
              <RoastScale roasts={roasts} params={params} />
            </div>
          )}
          {showGrind && (
            <div {...panel("formato")}>
              <Chips legend="Molienda" param="formato" options={grinds} params={params} />
            </div>
          )}
        </div>
      )}

      <div className={`flex items-center justify-between gap-4 ${anyGroup ? "mt-4 md:mt-6" : ""}`}>
        <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {total} {total === 1 ? "producto" : "productos"}
          {anyActive && (
            <>
              <span aria-hidden> · </span>
              <Link
                href={clearHref(params)}
                scroll={false}
                className="whitespace-nowrap text-foreground underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground"
              >
                Quitar filtros
              </Link>
            </>
          )}
        </p>
        <SortMenu label={sortLabel}>
          {SORT_OPTIONS.map((o) => (
            <Link
              key={o.label}
              href={hrefWith(params, "orden", o.value || null)}
              scroll={false}
              aria-current={sort === o.value ? "true" : undefined}
              className="flex items-center gap-2 rounded-sm px-2.5 py-2 text-sm text-foreground hover:bg-muted"
            >
              <Check
                className={`size-3.5 shrink-0 ${sort === o.value ? "opacity-100" : "opacity-0"}`}
                aria-hidden
              />
              {o.label}
            </Link>
          ))}
        </SortMenu>
      </div>
    </div>
  );
}

type GroupKey = "tipo" | "tueste" | "formato";

/** Etiqueta corta de la opción elegida en un grupo, para el botón plegado en móvil. */
function pickedLabel(options: FilterOption[], value: string | null) {
  return options.find((o) => o.value === value)?.label ?? null;
}

// En móvil el botón ya nombra el grupo: la leyenda queda solo para lectores de pantalla.
const LABEL = "text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground max-md:sr-only";

/** La escala de tueste en tres tramos tocables; el elegido se llena como en la ficha. */
function RoastScale({ roasts, params }: { roasts: RoastOption[]; params: URLSearchParams }) {
  const current = params.get("tueste");
  return (
    <fieldset className="min-w-0 lg:shrink-0">
      <legend className={`${LABEL} mb-3`}>Tueste</legend>
      <div className="flex gap-1.5">
        {roasts.map((r) => {
          const on = current === r.value;
          const empty = r.count === 0 && !on;
          const boxes = Array.from({ length: r.max - r.min + 1 }, (_, i) => r.min + i);
          const body = (
            <>
              <span className="flex gap-[3px]" aria-hidden>
                {boxes.map((lvl) => (
                  <span
                    key={lvl}
                    className="h-3 w-[22px] sm:w-7 rounded-[1px] transition-colors duration-200"
                    // Más oscura cada cajita, como el grano al tostarse: tenue en reposo, plena al elegir.
                    style={{
                      backgroundColor: `color-mix(in srgb, var(--foreground) ${on ? 28 + lvl * 8 : 6 + lvl * 2.5}%, transparent)`,
                    }}
                  />
                ))}
              </span>
              <span className="mt-2 flex items-baseline gap-1.5 text-sm">
                <span className={on ? "text-foreground font-medium" : "text-muted-foreground group-hover:text-foreground"}>
                  {r.label}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">{r.count}</span>
              </span>
            </>
          );
          return empty ? (
            <span key={r.value} className="flex flex-col opacity-40" aria-disabled="true">
              {body}
            </span>
          ) : (
            <Link
              key={r.value}
              href={hrefWith(params, "tueste", on ? null : r.value)}
              scroll={false}
              aria-pressed={on}
              aria-label={`Tueste ${r.label.toLowerCase()}, ${r.count} ${r.count === 1 ? "café" : "cafés"}${on ? " (quitar filtro)" : ""}`}
              className="group flex flex-col rounded-sm py-1 pr-1"
            >
              {body}
            </Link>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Fichas de un solo toque: tipo de café o molienda. Tocar la activa quita el filtro. */
function Chips({
  legend,
  param,
  options,
  params,
}: {
  legend: string;
  param: string;
  options: FilterOption[];
  params: URLSearchParams;
}) {
  const current = params.get(param);
  return (
    <fieldset className="min-w-0">
      <legend className={`${LABEL} mb-3`}>{legend}</legend>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
        {options.map((o) => {
          const on = current === o.value;
          // Con los demás filtros puestos esta opción no daría nada: se ve, pero apagada.
          if (o.count === 0 && !on) {
            return (
              <span
                key={o.value}
                aria-disabled="true"
                title={o.hint ?? undefined}
                className="inline-flex h-9 shrink-0 cursor-default items-center gap-1.5 rounded-full border border-border px-4 text-sm text-foreground opacity-40"
              >
                {o.label}
                {o.hint && <span className="text-muted-foreground">· {o.hint}</span>}
                <span className="text-xs tabular-nums text-muted-foreground">0</span>
              </span>
            );
          }
          return (
            <Link
              key={o.value}
              href={hrefWith(params, param, on ? null : o.value)}
              scroll={false}
              aria-pressed={on}
              title={o.hint ?? undefined}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors ${
                on
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-foreground hover:border-foreground/40"
              }`}
            >
              {o.label}
              {o.hint && (
                <span className={on ? "text-background/70" : "text-muted-foreground"}>
                  · {o.hint}
                </span>
              )}
              <span className={`text-xs tabular-nums ${on ? "text-background/70" : "text-muted-foreground"}`}>
                {o.count}
              </span>
            </Link>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Menú de orden: se cierra al elegir, al tocar fuera o con Escape. */
function SortMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      // El foco vuelve al botón en vez de perderse en el <body>.
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      // Con Tab fuera del menú se cierra, igual que al tocar fuera.
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <span className="max-sm:sr-only">Ordenar:</span> <span className="text-foreground">{label}</span>
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        // Delegación: cierra al elegir una de las opciones (son <Link>, alcanzables con Tab).
        // unslop-anything-ignore clickable-div
        <div
          id={id}
          onClick={() => setOpen(false)}
          className="absolute right-0 top-full z-30 mt-1 min-w-48 rounded-md bg-card p-1 shadow-lg ring-1 ring-foreground/10"
        >
          {children}
        </div>
      )}
    </div>
  );
}
