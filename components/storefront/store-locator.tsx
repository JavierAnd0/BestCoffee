"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { StoreLocation } from "@/lib/mocks/static";

interface StoreLocatorProps {
  stores: StoreLocation[];
  /** Muestra la invitación a comprar en línea (la tienda tiene catálogo). */
  showOnlineShop?: boolean;
}

/** El mapper deja 0,0 cuando la sede no tiene coordenadas: no va al mapa. */
function hasCoords(store: StoreLocation): boolean {
  return store.coordinates.lat !== 0 || store.coordinates.lng !== 0;
}

function fullAddress(store: StoreLocation): string {
  return [store.address, store.city].filter(Boolean).join(", ");
}

// ── Horario: "Lun–Dom · 7:00–20:00" → abierto o cerrado ahora (hora de Colombia) ──

const DAY_KEYS = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];
const DAY_NAMES = ["el domingo", "el lunes", "el martes", "el miércoles", "el jueves", "el viernes", "el sábado"];
const dayIndex = (s: string) =>
  DAY_KEYS.indexOf(s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").slice(0, 3));

interface Schedule {
  days: Set<number>;
  open: number; // minutos desde medianoche
  close: number;
}

/** Interpreta el horario escrito en el panel. Si no lo entiende, no se afirma nada. */
function parseHours(text: string): Schedule | null {
  const m = text.match(
    /([A-Za-zÁÉÍÓÚáéíóú]{3})[a-záéíóú]*\s*[–-]\s*([A-Za-zÁÉÍÓÚáéíóú]{3})[a-záéíóú]*\D*?(\d{1,2})[:.](\d{2})\s*[–-]\s*(\d{1,2})[:.](\d{2})/,
  );
  if (!m) return null;
  const from = dayIndex(m[1]);
  const to = dayIndex(m[2]);
  if (from < 0 || to < 0) return null;
  const days = new Set<number>();
  for (let d = from; ; d = (d + 1) % 7) {
    days.add(d);
    if (d === to) break;
  }
  return { days, open: +m[3] * 60 + +m[4], close: +m[5] * 60 + +m[6] };
}

function bogotaNow(): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, minutes: +get("hour") * 60 + +get("minute") };
}

const hhmm = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const suffix = h < 12 ? "a. m." : "p. m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${suffix}`;
};

function statusFor(hours: string): { open: boolean; text: string } | null {
  const s = parseHours(hours);
  if (!s) return null;
  const { day, minutes } = bogotaNow();
  if (s.days.has(day) && minutes >= s.open && minutes < s.close) {
    return { open: true, text: `Abierto · cierra a las ${hhmm(s.close)}` };
  }
  // Próxima apertura: hoy más tarde o el siguiente día que abra.
  for (let i = 0; i < 7; i++) {
    const d = (day + i) % 7;
    if (!s.days.has(d) || (i === 0 && minutes >= s.open)) continue;
    const when = i === 0 ? "hoy" : i === 1 ? "mañana" : DAY_NAMES[d];
    return { open: false, text: `Cerrado · abre ${when} a las ${hhmm(s.open)}` };
  }
  return { open: false, text: "Cerrado" };
}

// Se recalcula cada minuto; en el servidor no hay estado (evita diferencias al hidratar).
let tick = 0;
const subscribe = (cb: () => void) => {
  const id = window.setInterval(() => {
    tick++;
    cb();
  }, 60_000);
  return () => window.clearInterval(id);
};

function OpenStatus({ hours }: { hours: string }) {
  const now = useSyncExternalStore(subscribe, () => tick, () => -1);
  if (now < 0) return null;
  const st = statusFor(hours);
  if (!st) return null;
  return (
    <p className="flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className={`size-2 rounded-full ${st.open ? "bg-[color:var(--accent)]" : "border border-foreground/40"}`}
      />
      <span className={st.open ? "text-foreground" : "text-muted-foreground"}>{st.text}</span>
    </p>
  );
}

/**
 * Sedes como lugares: cada una es un bloque propio con su nombre, si está
 * abierta ahora, la dirección y las tres acciones que sirven en la calle
 * (llegar, Waze, llamar). El mapa acompaña a cada sede, no la reemplaza.
 */
export function StoreLocator({ stores, showOnlineShop = false }: StoreLocatorProps) {
  return (
    <div>
      <ol className="border-t border-border">
        {stores.map((store) => {
          const coords = hasCoords(store);
          const directions = coords
            ? `https://www.google.com/maps/dir/?api=1&destination=${store.coordinates.lat},${store.coordinates.lng}`
            : store.googleMapsUrl ??
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress(store))}`;
          const tel = store.phone.replace(/[^\d+]/g, "");
          return (
            <li
              key={store.slug}
              className="grid gap-8 border-b border-border py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:py-16"
            >
              <div className="flex flex-col">
                <h2 className="font-display text-4xl font-light leading-none tracking-tight sm:text-5xl">
                  {store.name}
                </h2>
                {store.neighborhood && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    {[store.neighborhood, store.city].filter(Boolean).join(", ")}
                  </p>
                )}

                <div className="mt-6 space-y-2">
                  {store.hours && <OpenStatus hours={store.hours} />}
                  <p className="text-base">{fullAddress(store)}</p>
                  {store.hours && <p className="text-sm text-muted-foreground">{store.hours}</p>}
                </div>

                {store.description && (
                  <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">{store.description}</p>
                )}

                {store.features?.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {store.features.map((f) => (
                      <li key={f} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                        {f}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-8 flex flex-wrap gap-2 lg:mt-auto lg:pt-8">
                  <a
                    href={directions}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-xs font-medium uppercase tracking-[0.18em] text-background transition-opacity hover:opacity-80"
                  >
                    Cómo llegar
                  </a>
                  {store.wazeUrl && (
                    <a
                      href={store.wazeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm hover:border-foreground/40"
                    >
                      Waze
                    </a>
                  )}
                  {tel && (
                    <a
                      href={`tel:${tel}`}
                      className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm tabular-nums hover:border-foreground/40"
                    >
                      Llamar
                    </a>
                  )}
                </div>
              </div>

              {coords && (
                <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-muted lg:aspect-auto lg:min-h-[340px]">
                  <iframe
                    title={`Mapa de ${store.name}`}
                    src={`https://maps.google.com/maps?q=${store.coordinates.lat},${store.coordinates.lng}&hl=es&z=16&output=embed`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="absolute inset-0 size-full border-0 grayscale-[0.35] sepia-[0.12]"
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {showOnlineShop && (
        <div className="mt-14 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-display text-2xl sm:text-3xl">¿No te queda cerca? Te lo enviamos.</p>
          <Link
            href="/catalogo"
            className="group inline-flex items-center gap-2 text-sm underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground"
          >
            Pedir en línea
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      )}
    </div>
  );
}
