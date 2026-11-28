"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { matchPreset, type DemoState } from "@/lib/demo-plan";
import { shippingEmailHtml } from "./shipping-email";
import landing from "./landing.module.css";
import styles from "./try-it.module.css";

/**
 * "Lo demás corre por nuestra cuenta": un panel real en miniatura y la tienda
 * que cambia al instante. Lo que el visitante armó en "Arma tu sitio" decide qué
 * tareas, módulos y piezas de la tienda aparecen. El correo de despacho es la
 * plantilla real del backend. Datos de ejemplo; nada sale del navegador.
 */

type TaskKey = "name" | "lema" | "portada" | "price" | "publish" | "guide" | "coupon" | "ship";
type Photo = "1" | "2" | "u";

const TASKS: Record<TaskKey, { label: string; short: string; done: string }> = {
  name: { label: "Escribe el nombre de tu café", short: "el nombre de tu café", done: "Listo, tu sitio ya lleva tu nombre" },
  lema: { label: "Escribe tu mensaje de bienvenida", short: "tu mensaje", done: "Listo, tu portada ya muestra tu mensaje" },
  portada: { label: "Cambia la foto de portada", short: "la foto de portada", done: "Listo, cambiaste la foto de tu portada" },
  price: { label: "Cambia el precio del Guji", short: "el precio del Guji", done: "Listo, el precio ya cambió en tu tienda" },
  publish: { label: "Publica el lote nuevo", short: "el lote nuevo", done: "Listo, el lote nuevo ya está en tu tienda" },
  guide: { label: "Publica la guía del V60", short: "la guía del V60", done: "Listo, la guía ya está en tu tienda" },
  coupon: { label: "Activa el cupón de bienvenida", short: "el cupón", done: "Listo, el cupón ya se anuncia en tu tienda" },
  ship: { label: "Despacha el pedido de María", short: "el pedido de María", done: "Listo, a María le llegó el correo" },
};
const TEXT_TASKS: TaskKey[] = ["name", "lema"];

/** La primera tarea siempre es tu marca; las otras dos salen de lo que armaste. */
function tasksFor(s: DemoState): TaskKey[] {
  if (!s.catalog) return ["name", "lema", "portada"];
  if (!s.checkout) return ["name", "publish", s.blog ? "guide" : "price"];
  return ["name", "ship", s.discountCodes ? "coupon" : "price"];
}

const OPTIONS: { id: string; label: string }[] = [
  { id: "landing", label: "una página de marca" },
  { id: "catalog", label: "una vitrina de cafés" },
  { id: "orders", label: "una tienda en línea" },
  { id: "full", label: "una tienda completa" },
];

const DEFAULT_NAME = "Tu Marca";
const DEFAULT_LEMA = "Café de origen, de la finca a tu taza.";
const ACCENT = "#b85c32";
const START = 52000;
const MIN = 30000;
const MAX = 90000;
const fmt = (n: number) => "$" + n.toLocaleString("es-CO");

const PHOTOS: Record<"1" | "2" | "3", string> = {
  "1": "/img/pruebalo/portada-vapor.webp",
  "2": "/img/pruebalo/portada-contraluz.webp",
  "3": "/img/pruebalo/portada-latte.webp",
};

interface Edits {
  name: string;
  lema: string;
  photo: Photo;
  price: number;
  publish: boolean;
  guide: boolean;
  coupon: boolean;
  shipped: boolean;
}
const INITIAL: Edits = { name: "", lema: DEFAULT_LEMA, photo: "1", price: START, publish: false, guide: false, coupon: false, shipped: false };

/** Una tarea está hecha si el panel lo muestra así: deshacer la destacha. */
function isDone(k: TaskKey, e: Edits): boolean {
  switch (k) {
    case "name":
      return !["", DEFAULT_NAME.toLowerCase()].includes(e.name.trim().toLowerCase());
    case "lema":
      return e.lema.trim() !== "" && e.lema.trim() !== DEFAULT_LEMA;
    case "portada":
      return e.photo !== "1";
    case "price":
      return e.price !== START;
    case "ship":
      return e.shipped;
    default:
      return e[k];
  }
}

export const slugOf = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "") || "tumarca";

const prefersReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 899px)").matches;

export function TryIt({
  state,
  onPick,
  demoUrl,
  onName,
}: {
  /** Lo que el visitante armó en "Arma tu sitio". */
  state: DemoState;
  /** Cambia la selección (también la de "Arma tu sitio"). */
  onPick: (presetId: string) => void;
  demoUrl: string | null;
  /** Avisa el nombre que escribió (ya sin teclear), para "Que te encuentren". */
  onName?: (name: string) => void;
}) {
  const [e, setE] = useState<Edits>(INITIAL);
  const [userUrl, setUserUrl] = useState("");
  const [upErr, setUpErr] = useState("");
  const [mailName, setMailName] = useState(DEFAULT_NAME);
  const [toast, setToast] = useState<{ msg: string; back: boolean } | null>(null);

  const tasks = useMemo(() => tasksFor(state), [state]);
  const done = useMemo(() => new Set(tasks.filter((k) => isDone(k, e))), [tasks, e]);
  const all = done.size === tasks.length;
  const can = (k: TaskKey) => tasks.includes(k);

  const preset = matchPreset(state) ?? "custom";
  const brandName = e.name.trim() || DEFAULT_NAME;
  const slug = slugOf(brandName);

  /* ── referencias de la tienda para desplazarla y resaltar lo que cambió ── */
  /* Las piezas se marcan con data-k y se buscan solo en manejadores y efectos. */
  const rootRef = useRef<HTMLDivElement>(null);
  const el = (k: string) => rootRef.current?.querySelector<HTMLElement>(`[data-k="${k}"]`) ?? null;
  const toastT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const announced = useRef<Set<TaskKey>>(new Set());
  const mailReveal = useRef(false);

  const showToast = useCallback((msg: string, back = false) => {
    if (!isPhone()) return;
    setToast({ msg, back });
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(null), back ? 5000 : 3500);
  }, []);

  const later = (fn: () => void) => requestAnimationFrame(() => requestAnimationFrame(fn));
  const flash = (node?: HTMLElement | null) => {
    if (!node) return;
    node.classList.remove(styles.flash);
    void node.offsetWidth;
    node.classList.add(styles.flash);
  };
  /** Lleva la tienda (su propio scroll) hasta lo que cambió. */
  const reveal = (node?: HTMLElement | null) => {
    const box = el("scroll");
    if (!node || !box) return;
    const top = node.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12;
    box.scrollTo({ top: Math.max(0, top), behavior: prefersReduced() ? "auto" : "smooth" });
  };
  /** Lleva el final de un elemento (el botón del correo) al borde de abajo de la tienda. */
  const revealEnd = (node?: HTMLElement | null) => {
    const box = el("scroll");
    if (!node || !box) return;
    const top = node.getBoundingClientRect().bottom - box.getBoundingClientRect().top + box.scrollTop - box.clientHeight + 12;
    box.scrollTo({ top: Math.max(0, top), behavior: prefersReduced() ? "auto" : "smooth" });
  };
  const typingT = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Mientras escribes, la tienda se mueve una sola vez cuando haces una pausa. */
  const showSoon = (fn: () => void) => {
    clearTimeout(typingT.current);
    typingT.current = setTimeout(fn, 450);
  };
  const show = (target: string, highlight = target) =>
    later(() => {
      reveal(el(target));
      flash(el(highlight));
    });

  /* Avisa una sola vez cuando una tarea pasa a hecha; los campos de texto esperan a que dejes de escribir. */
  const doneKey = [...done].sort().join(",");
  useEffect(() => {
    for (const k of announced.current) if (!done.has(k)) announced.current.delete(k);
    const fresh = [...done].filter((k) => !announced.current.has(k));
    if (!fresh.length) return;
    const t = setTimeout(
      () => {
        fresh.forEach((k) => announced.current.add(k));
        showToast(TASKS[fresh[fresh.length - 1]].done);
      },
      fresh.some((k) => TEXT_TASKS.includes(k)) ? 450 : 0,
    );
    return () => clearTimeout(t);
    // doneKey resume `done` para no repetir el efecto en cada tecla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneKey, showToast]);

  /* El correo se regenera cuando dejas de escribir el nombre, no en cada tecla. */
  useEffect(() => {
    const t = setTimeout(() => {
      setMailName(brandName);
      onName?.(brandName);
    }, 450);
    return () => clearTimeout(t);
  }, [brandName, onName]);

  /* El correo se mide al cargar y cuando cambia el tamaño de la pantalla (también se encoge). */
  const fitMail = useCallback(() => {
    const fr = el("mailFrame") as HTMLIFrameElement | null;
    if (!fr) return;
    try {
      fr.style.height = "1px";
      fr.style.height = (fr.contentDocument?.documentElement.scrollHeight ?? 420) + "px";
    } catch {
      /* el iframe aún no carga */
    }
  }, []);
  useEffect(() => {
    window.addEventListener("resize", fitMail);
    return () => window.removeEventListener("resize", fitMail);
  }, [fitMail]);

  useEffect(
    () => () => {
      clearTimeout(toastT.current);
      clearTimeout(typingT.current);
    },
    [],
  );
  useEffect(() => () => void (userUrl && URL.revokeObjectURL(userUrl)), [userUrl]);

  /* ── acciones del panel ── */
  const setPrice = (n: number) => {
    const next = Math.min(MAX, Math.max(MIN, n));
    if (next === e.price) return;
    setE({ ...e, price: next });
    show("priceCard", "storePrice");
  };
  const toggle = (k: "publish" | "guide" | "coupon", target: string) => {
    const on = !e[k];
    setE({ ...e, [k]: on });
    if (on) show(target);
  };
  const ship = () => {
    setE({ ...e, shipped: true });
    mailReveal.current = true;
    later(() => {
      reveal(el("mail"));
      flash(el("mail"));
      (el("status") as HTMLElement | null)?.focus({ preventScroll: true });
    });
  };
  const pickPhoto = (p: Photo) => {
    setE({ ...e, photo: p });
    show("hero");
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const onFile = () => {
    const input = fileRef.current;
    const f = input?.files?.[0];
    if (input) input.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) return setUpErr("Ese archivo no es una foto. Elige una en JPG o PNG.");
    const url = URL.createObjectURL(f);
    const probe = new window.Image();
    probe.onload = () => {
      setUpErr("");
      setUserUrl(url);
      setE((cur) => ({ ...cur, photo: "u" }));
      show("hero");
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      setUpErr("No pudimos abrir esa foto. Prueba con otra.");
    };
    probe.src = url;
  };
  const reset = () => {
    setE(INITIAL);
    setUserUrl("");
    setUpErr("");
    setToast(null);
    clearTimeout(typingT.current);
    announced.current.clear();
    el("scroll")?.scrollTo({ top: 0 });
  };

  /* Celular: "Ver" lleva a la tienda; desde allá, "Volver" lleva a la siguiente tarea. */
  const onToastGo = () => {
    const back = toast?.back;
    setToast(null);
    const target = back ? el("todo") : el("store");
    target?.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "start" });
    (back ? el("todo") : el("scroll"))?.focus({ preventScroll: true });
    if (!back) {
      const next = tasks.find((k) => !done.has(k));
      if (next) setTimeout(() => showToast("Ahora: " + TASKS[next].short, true), 700);
    }
  };

  /* ── lo que muestra la tienda: lo que puedes editar en esta selección; lo demás, como viene ── */
  const has = (k: keyof DemoState) => state[k];
  const brandOnly = !has("catalog");
  const heroPhoto = can("portada") ? e.photo : "1";
  const lemaShown = (can("lema") && e.lema.trim()) || DEFAULT_LEMA;
  const priceShown = can("price") ? e.price : START;
  const menu = ["Inicio", has("catalog") && "Café", has("accessories") && "Accesorios", has("subscriptions") && "Suscripciones", has("blog") && "Aprende", brandOnly && "Historia", "Contacto"].filter(
    Boolean,
  ) as string[];
  const mod = (m: "brand" | "products" | "content" | "coupons" | "orders") =>
    ({
      brand: can("name"),
      products: can("price") || can("publish"),
      content: can("guide"),
      coupons: can("coupon"),
      orders: can("ship"),
    })[m];

  const closing = all ? (
    <>
      <b>Eso fue todo tu trabajo técnico.</b> <b>Los pagos, los correos y la seguridad corren por nuestra cuenta.</b>
    </>
  ) : (
    <>
      Esto es lo que harás en tu panel. <b>Los pagos, los correos y la seguridad corren por nuestra cuenta.</b>
    </>
  );

  const sw = (on: boolean, onLabel: string, offLabel: string) => (
    <>
      <i />
      <span>{on ? onLabel : offLabel}</span>
    </>
  );

  return (
    <div className={styles.root} ref={rootRef}>
      <div className={styles.top}>
        <h2 id="extras-title" className={landing.h2}>
          Lo demás corre por nuestra cuenta.
        </h2>
        <p className={styles.lead}>
          Nosotros nos encargamos de los pagos, los correos, el dominio y la seguridad. Tú solo actualizas tu café desde un
          panel sencillo. Pruébalo: lo que cambies se ve al instante en tu tienda.
        </p>
      </div>

      <p className={styles.armaste}>
        <label htmlFor="pr-preset">Mira el panel de</label>{" "}
        <select id="pr-preset" value={preset} onChange={(ev) => onPick(ev.target.value)}>
          {preset === "custom" && (
            <option value="custom" disabled>
              lo que armaste arriba
            </option>
          )}
          {OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </p>
      <p className={styles.also}>
        ¿Tu café necesita algo que no está en la lista? <b>También lo construimos.</b>
      </p>

      <div className={styles.demo}>
        {/* ── Panel (lenguaje del /admin real) ── */}
        <div className={`${styles.frame} ${styles.panel}`}>
          <div className={styles.bar}>
            <b>Tu panel</b> <span>{slug}.co/admin</span>
          </div>
          <div className={styles.pBody}>
            <div className={styles.todo} data-k="todo" tabIndex={-1}>
              <p className={styles.todoHead}>
                Pruébalo{" "}
                <span aria-live="polite">
                  {done.size} de {tasks.length}
                </span>
              </p>
              <ol>
                {tasks.map((k) => (
                  <li key={k} data-done={done.has(k) || undefined}>
                    <i />
                    {TASKS[k].label}
                  </li>
                ))}
              </ol>
            </div>

            {mod("brand") && (
              <div className={styles.mod}>
                <h3>Tu marca</h3>
                <div className={styles.list}>
                  <div className={styles.rowStack}>
                    <label className={styles.name} htmlFor="pr-name">
                      Nombre de tu café
                    </label>
                    <input
                      className={styles.input}
                      id="pr-name"
                      maxLength={40}
                      placeholder="Ej.: Tostadora La Ceiba"
                      autoComplete="organization"
                      value={e.name}
                      onChange={(ev) => {
                        setE({ ...e, name: ev.target.value });
                        showSoon(() => el("scroll")?.scrollTo({ top: 0, behavior: prefersReduced() ? "auto" : "smooth" }));
                      }}
                    />
                  </div>
                  {can("lema") && (
                    <div className={styles.rowStack}>
                      <label className={styles.name} htmlFor="pr-lema">
                        Mensaje de bienvenida
                      </label>
                      <input
                        className={styles.input}
                        id="pr-lema"
                        maxLength={60}
                        placeholder={DEFAULT_LEMA}
                        value={e.lema}
                        onChange={(ev) => {
                          setE({ ...e, lema: ev.target.value });
                          showSoon(() => show("hero", "lema"));
                        }}
                      />
                    </div>
                  )}
                  {can("portada") && (
                    <div className={`${styles.row} ${styles.noimg}`}>
                      <div>
                        <p className={styles.name}>Portada</p>
                        <p className={styles.sub}>Sube tu foto o usa una de ejemplo</p>
                      </div>
                      <div className={styles.photos} role="group" aria-label="Foto de portada">
                        {(["1", "2"] as const).map((p) => (
                          <button
                            key={p}
                            type="button"
                            className={styles.ph}
                            aria-pressed={e.photo === p}
                            aria-label={`Foto de ejemplo ${p}`}
                            onClick={() => pickPhoto(p)}
                          >
                            <Image src={PHOTOS[p]} alt="" fill sizes="56px" />
                          </button>
                        ))}
                        <button type="button" className={styles.upload} aria-pressed={e.photo === "u"} onClick={() => fileRef.current?.click()}>
                          Subir foto
                        </button>
                        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
                      </div>
                      {upErr && (
                        <p className={styles.upErr} role="alert">
                          {upErr}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {mod("products") && (
              <div className={styles.mod}>
                <h3>
                  Productos <small>Tus cafés</small>
                </h3>
                <div className={styles.list}>
                  {can("price") && (
                    <div className={styles.row}>
                      <Image className={styles.thumb} src="/img/pruebalo/cafe-guji.webp" alt="" width={44} height={44} />
                      <div>
                        <p className={styles.name}>Etiopía Guji</p>
                        <p className={styles.sub}>250 g · Activo</p>
                      </div>
                      <div className={styles.price} role="group" aria-label="Precio de Etiopía Guji">
                        <button type="button" aria-label="Bajar mil pesos" disabled={e.price <= MIN} onClick={() => setPrice(e.price - 1000)}>
                          −
                        </button>
                        <output aria-live="polite">{fmt(e.price)}</output>
                        <button type="button" aria-label="Subir mil pesos" disabled={e.price >= MAX} onClick={() => setPrice(e.price + 1000)}>
                          +
                        </button>
                      </div>
                    </div>
                  )}
                  {can("publish") && (
                    <div className={styles.row}>
                      <Image className={styles.thumb} src="/img/pruebalo/lote-61.webp" alt="" width={44} height={44} />
                      <div>
                        <p className={styles.name}>Colombia · Lote 61</p>
                        <p className={styles.sub}>{e.publish ? "250 g · Activo" : "Borrador"}</p>
                      </div>
                      <button
                        type="button"
                        className={styles.switch}
                        role="switch"
                        aria-checked={e.publish}
                        aria-label="Publicar Colombia, lote 61"
                        onClick={() => toggle("publish", "newCard")}
                      >
                        {sw(e.publish, "Publicado", "Publicar")}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {mod("content") && (
              <div className={styles.mod}>
                <h3>
                  Contenido <small>Blog</small>
                </h3>
                <div className={styles.list}>
                  <div className={`${styles.row} ${styles.noimg}`}>
                    <div>
                      <p className={styles.name}>Cómo preparar un V60 en casa</p>
                      <p className={styles.sub}>{e.guide ? "Publicada · enviada a tus suscriptores" : "Borrador · también va por correo a tus suscriptores"}</p>
                    </div>
                    <button
                      type="button"
                      className={styles.switch}
                      role="switch"
                      aria-checked={e.guide}
                      aria-label="Publicar la guía del V60"
                      onClick={() => toggle("guide", "blog")}
                    >
                      {sw(e.guide, "Publicada", "Publicar")}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {mod("coupons") && (
              <div className={styles.mod}>
                <h3>
                  Promociones <small>Cupones</small>
                </h3>
                <div className={styles.list}>
                  <div className={`${styles.row} ${styles.noimg}`}>
                    <div>
                      <p className={styles.name}>BIENVENIDA · 10%</p>
                      <p className={styles.sub}>{e.coupon ? "Activo · aparece en tu tienda" : "Inactivo"}</p>
                    </div>
                    <button
                      type="button"
                      className={styles.switch}
                      role="switch"
                      aria-checked={e.coupon}
                      aria-label="Activar el cupón BIENVENIDA"
                      onClick={() => toggle("coupon", "promo")}
                    >
                      {sw(e.coupon, "Activo", "Activar")}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {mod("orders") && (
              <div className={styles.mod}>
                <h3>
                  Pedidos <small>Hoy</small>
                </h3>
                <div className={styles.list}>
                  <div className={`${styles.row} ${styles.noimg}`}>
                    <div>
                      <p className={styles.name}>#10428 · María Restrepo</p>
                      <p className={styles.sub}>
                        <span className={styles.pay}>Pagado</span> · $63.400
                      </p>
                    </div>
                    <div className={styles.side}>
                      <span className={`${styles.pill} ${e.shipped ? styles.sent : styles.proc}`} data-k="status" tabIndex={-1}>
                        {e.shipped ? "Enviado" : "Procesando"}
                      </span>
                      {!e.shipped && (
                        <button type="button" className={styles.go} onClick={ship}>
                          Marcar enviado
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Tienda ── */}
        <div className={styles.storeCol}>
          <div className={`${styles.frame} ${styles.store}`} data-k="store">
            <div className={styles.bar}>
              <b>Tu tienda</b> <span>{slug}.co</span>
            </div>
            <div className={styles.scroll} data-k="scroll" tabIndex={0} role="region" aria-label="Vista de tu tienda">
              {can("coupon") && e.coupon && (
                <div className={styles.promo} data-k="promo">
                  10% en tu primera compra con el código BIENVENIDA
                </div>
              )}
              <div className={styles.sHead}>
                <span className={styles.logo} data-long={brandName.length > 18 || undefined}>
                  {brandName}
                </span>
                {has("checkout") && (
                  <span className={styles.icons} aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
                    </svg>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M5 7h14l-1.5 13h-11z" />
                      <path d="M9 7a3 3 0 0 1 6 0" />
                    </svg>
                  </span>
                )}
              </div>
              <div className={styles.menu}>
                {menu.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>

              <div className={styles.hero} data-k="hero">
                <div className={styles.bg}>
                  {(["1", "2", "3"] as const).map((p) => (
                    <Image key={p} src={PHOTOS[p]} alt="" fill sizes="(min-width: 900px) 640px, 100vw" data-on={heroPhoto === p || undefined} />
                  ))}
                  {userUrl && <Image src={userUrl} alt="Tu foto de portada" fill unoptimized data-on={heroPhoto === "u" || undefined} />}
                </div>
                <div className={styles.heroIn}>
                  <p className={styles.kick}>Café de especialidad</p>
                  <p className={`${styles.lema} ${styles.h}`} data-k="lema">
                    {lemaShown}
                  </p>
                  <span className={styles.btn}>{brandOnly ? "Escríbenos" : "Ver cafés"}</span>
                </div>
              </div>

              {has("catalog") && (
                <div className={styles.sec}>
                  <div className={styles.secHead}>
                    <h4 className={styles.h}>Nuestros cafés</h4>
                    <span>Ver todos</span>
                  </div>
                  <div className={styles.grid}>
                    <div className={styles.card} data-k="priceCard">
                      <div className={styles.im}>
                        <Image src="/img/pruebalo/cafe-guji.webp" alt="Etiopía Guji" fill sizes="(min-width: 900px) 200px, 45vw" />
                      </div>
                      <p className={styles.org}>Etiopía · Lavado</p>
                      <p className={styles.h}>Etiopía Guji</p>
                      <p className={styles.notes}>Floral, durazno, té negro</p>
                      <Roast n={3} />
                      <p className={styles.pr} data-k="storePrice">
                        {fmt(priceShown)} · 250 g
                      </p>
                      {has("reviews") && <span className={styles.rev}>Reseñas de clientes</span>}
                      <Actions sub={has("subscriptions")} buy={has("checkout")} />
                    </div>
                    <div className={styles.card}>
                      <div className={styles.im}>
                        <Image src="/img/pruebalo/cafe-esperanza.webp" alt="Finca La Esperanza" fill sizes="(min-width: 900px) 200px, 45vw" />
                      </div>
                      <p className={styles.org}>Huila · Honey</p>
                      <p className={styles.h}>Finca La Esperanza</p>
                      <p className={styles.notes}>Frutos rojos, panela, cítrico</p>
                      <Roast n={4} />
                      <p className={styles.pr}>$58.000 · 250 g</p>
                      {has("reviews") && <span className={styles.rev}>Reseñas de clientes</span>}
                      <Actions sub={has("subscriptions")} buy={has("checkout")} />
                    </div>
                    {has("accessories") && (
                      <div className={styles.card}>
                        <div className={styles.im}>
                          <Image src="/img/products/molino-manual-ed-vazquez.webp" alt="Molino manual de café" fill sizes="(min-width: 900px) 200px, 45vw" />
                        </div>
                        <p className={styles.org}>Accesorios</p>
                        <p className={styles.h}>Molino manual</p>
                        <p className={styles.notes}>Muelas cónicas de acero</p>
                        <p className={styles.pr}>$210.000</p>
                        <Actions sub={false} buy={has("checkout")} />
                      </div>
                    )}
                    {can("publish") && e.publish && (
                      <div className={styles.card} data-k="newCard">
                        <div className={styles.im}>
                          <Image src="/img/pruebalo/lote-61.webp" alt="Saco de café de Colombia, lote 61" fill sizes="(min-width: 900px) 200px, 45vw" />
                          <span className={styles.tag}>Nuevo</span>
                        </div>
                        <p className={styles.org}>Nariño · Natural</p>
                        <p className={styles.h}>Colombia · Lote 61</p>
                        <p className={styles.notes}>Cacao, naranja, vino tinto</p>
                        <Roast n={5} />
                        <p className={styles.pr}>$61.000 · 250 g</p>
                        <Actions sub={false} buy={has("checkout")} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {has("subscriptions") && (
                <div className={styles.subBand}>
                  <div>
                    <p className={styles.h}>Tu café, cada mes</p>
                    <small>Lo recibes en casa y lo pausas cuando quieras.</small>
                  </div>
                  <span className={styles.btn}>Suscribirme</span>
                </div>
              )}

              <div className={styles.sec}>
                <div className={styles.secHead}>
                  <h4 className={styles.h}>Nuestra historia</h4>
                </div>
                <div className={styles.story}>
                  <p>Aquí va tu historia: cómo empezaste, de dónde viene tu café y cómo lo tuestas, con tus fotos y tus palabras.</p>
                  <div className={styles.storyImg}>
                    <Image src="/img/sacos-cafe-verde.jpg" alt="Sacos de café verde en la bodega" fill sizes="(min-width: 900px) 260px, 80vw" />
                  </div>
                </div>
              </div>

              {can("guide") && e.guide && (
                <div className={styles.sec} data-k="blog">
                  <div className={styles.secHead}>
                    <h4 className={styles.h}>Aprende</h4>
                    <span>Blog</span>
                  </div>
                  <div className={styles.post}>
                    <Image src="/img/pruebalo/guia-v60.webp" alt="" width={96} height={96} />
                    <div>
                      <p className={styles.h}>Cómo preparar un V60 en casa</p>
                      <small>Guía · 4 min de lectura</small>
                    </div>
                  </div>
                </div>
              )}

              {brandOnly && (
                <div className={styles.sec}>
                  <div className={styles.secHead}>
                    <h4 className={styles.h}>Visítanos</h4>
                  </div>
                  <div className={styles.visit}>
                    <div>
                      <b>Dónde estamos</b>Tu dirección
                      <br />
                      <span className={styles.lnk}>Cómo llegar</span>
                    </div>
                    <div>
                      <b>Horario</b>
                      <dl>
                        <dt>Lun a vie</dt>
                        <dd>Tu horario</dd>
                        <dt>Sábado</dt>
                        <dd>Tu horario</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              )}

              {can("ship") && (
                <div className={styles.mail} data-k="mail">
                  <p className={styles.mailLabel}>{e.shipped ? "Correo que recibió María" : "Correo de María"}</p>
                  {e.shipped ? (
                    <div className={styles.mailBox}>
                      <iframe
                        data-k="mailFrame"
                        title="Correo «Tu café ya salió» que recibió María"
                        sandbox="allow-same-origin"
                        srcDoc={shippingEmailHtml({ name: mailName, domain: slugOf(mailName) + ".co", accent: ACCENT })}
                        onLoad={(ev) => {
                          fitMail();
                          if (mailReveal.current) {
                            mailReveal.current = false;
                            revealEnd(ev.currentTarget);
                          }
                        }}
                      />
                    </div>
                  ) : (
                    <p className={styles.mailEmpty}>Le llega cuando marcas su pedido como enviado.</p>
                  )}
                </div>
              )}

              <div className={styles.foot}>
                <b>{brandName}</b>
                <span>Hecho con Bestkofi</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.done}>
        <p key={String(all)} className={all ? styles.flash : undefined}>
          {closing}
        </p>
        <div className={styles.ctas}>
          <a className={`${styles.cta} ${styles.main}`} href={demoUrl ?? "#arma"}>
            Abrir la demo completa
          </a>
          <button type="button" className={`${styles.cta} ${styles.line}`} onClick={reset}>
            Volver a empezar
          </button>
        </div>
      </div>
      <p className={styles.fine}>Demostración con datos de ejemplo.</p>

      <div className={styles.toast} data-on={toast ? "" : undefined} role="status">
        <span>{toast?.msg}</span>
        <button type="button" onClick={onToastGo} tabIndex={toast ? 0 : -1}>
          {toast?.back ? "Volver" : "Ver"}
        </button>
      </div>
    </div>
  );
}

function Roast({ n }: { n: number }) {
  return (
    <div className={styles.roast} aria-label={`Tueste ${n} de 9`}>
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} data-on={i < n || undefined} />
      ))}
    </div>
  );
}

function Actions({ sub, buy }: { sub: boolean; buy: boolean }) {
  if (!sub && !buy) return null;
  return (
    <div className={styles.act}>
      {buy && <span className={styles.btn}>Agregar</span>}
      {sub && <span className={`${styles.btn} ${styles.btnLine}`}>Suscribirme</span>}
    </div>
  );
}
