"use client";

import { useEffect, useRef, useState } from "react";
import type { DemoState } from "@/lib/demo-plan";
import landing from "./landing.module.css";
import styles from "./find-it.module.css";

/**
 * "Que te encuentren": cómo se ve la marca del visitante cuando alguien busca
 * café en Google o le pregunta a un asistente con IA. Usa el nombre que
 * escribió en "Pruébalo tú" y lo que eligió en "Arma tu sitio". Todo lo que
 * afirma existe en la plataforma: dominio propio, sitemap, datos
 * estructurados de cada café (lib/seo.ts), llms.txt y robots.txt abierto a
 * los rastreadores de IA (app/robots.ts).
 */
export function FindIt({ brand, domain, state }: { brand: string; domain: string; state: DemoState }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [typed, setTyped] = useState(0);
  const [done, setDone] = useState(false);

  const sells = state.checkout;
  const catalog = state.catalog;
  const query = sells ? "comprar café de Huila en línea" : catalog ? "café de especialidad de Huila" : "tostadora de café en Bogotá";

  /* La búsqueda se escribe una sola vez, cuando la sección entra en pantalla. */
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setDone(true);
        else setOn(true);
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!on || done) return;
    const t = setTimeout(
      () => {
        if (typed + 1 >= query.length) setDone(true);
        setTyped(typed + 1);
      },
      typed === 0 ? 260 : 34,
    );
    return () => clearTimeout(t);
  }, [on, done, typed, query.length]);

  // Si cambia la selección después de escribirla, la búsqueda nueva aparece completa.
  const shown = done ? query : query.slice(0, typed);

  const what = sells
    ? "Compra en línea con envío a toda Colombia."
    : catalog
      ? "Conoce sus cafés, sus notas y sus precios."
      : "Su historia, dónde encontrarlos y cómo escribirles.";

  const answer = sells ? (
    <>
      Puedes pedirlo en <b>{brand}</b>. Tuestan en lotes pequeños y lo envían a toda Colombia. Su Huila de 340 g
      cuesta $52.000.
    </>
  ) : catalog ? (
    <>
      <b>{brand}</b> tiene un Huila de origen único con notas de panela y cacao, a $52.000 la bolsa de 340 g. En su
      sitio ves todos sus cafés.
    </>
  ) : (
    <>
      Te recomiendo <b>{brand}</b>, una tostadora de café de especialidad. En su sitio cuentan su historia y puedes
      escribirles directamente.
    </>
  );

  return (
    <div className={styles.root} ref={rootRef} data-wait={(on && !done) || undefined} data-done={done || undefined}>
      <div className={styles.head}>
        <h2 id="encuentren-title" className={landing.h2}>
          Que te encuentren.
        </h2>
        <p className={landing.lead}>
          Tu sitio sale listo para que Google y los asistentes con IA entiendan tu café y lo recomienden cuando
          alguien lo busca.
        </p>
      </div>

      <div className={styles.scene}>
        <p className={styles.query} aria-label={`Alguien busca: ${query}`}>
          <svg className={styles.glass} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m15.5 15.5 5 5" />
          </svg>
          <span aria-hidden="true">
            {shown}
            <i className={styles.caret} />
          </span>
        </p>

        <div className={styles.answers}>
          <article className={styles.card} aria-label="Así apareces en Google">
            <p className={styles.where}>En Google</p>
            <div className={styles.site}>
              <span className={styles.fav} aria-hidden="true">
                {brand.charAt(0)}
              </span>
              <span className={styles.siteText}>
                <span className={styles.siteName}>{brand}</span>
                <span className={styles.siteUrl}>https://{domain}</span>
              </span>
            </div>
            <p className={styles.title}>
              {brand}
              {catalog ? " · Café de especialidad de Huila" : " · Tostadora de café"}
            </p>
            <p className={styles.desc}>
              Café de especialidad colombiano, tostado en lotes pequeños. {what}
            </p>
            {catalog && (
              <p className={styles.rich}>
                <span>$52.000</span>
                <span>Huila · 340 g</span>
                <span>{sells ? "Disponible" : "Origen único"}</span>
              </p>
            )}
            {state.blog && (
              <p className={styles.links}>
                <span>Guía del V60</span>
                <span>Nuestros cafés</span>
              </p>
            )}
          </article>

          <article className={styles.card} aria-label="Así te recomienda un asistente con IA">
            <p className={styles.where}>En un asistente con IA</p>
            <p className={styles.ask}>{sells ? "¿Dónde compro café de Huila en línea?" : "¿Qué café de Huila me recomiendas?"}</p>
            <p className={styles.reply}>{answer}</p>
            <p className={styles.source}>
              <span className={styles.fav} aria-hidden="true">
                {brand.charAt(0)}
              </span>
              {domain}
            </p>
          </article>
        </div>
        <p className={styles.note}>Ejemplo con el nombre que escribiste arriba.</p>
      </div>

      <div className={styles.how}>
        <p className={styles.honest}>
          Nadie puede prometerte el primer lugar en Google. <span>Lo que sí hacemos es que nada técnico te frene.</span>
        </p>
        <dl className={styles.facts}>
          <div>
            <dt>Tu dominio, tu nombre</dt>
            <dd>Tu sitio vive en tu propio dominio. Cada visita y cada enlace suman a tu marca, no a la nuestra.</dd>
          </div>
          <div>
            <dt>Cada café, bien explicado</dt>
            <dd>
              Origen, notas, tueste y precio van marcados como los leen los buscadores, para que muestren tu café
              con precio y disponibilidad.
            </dd>
          </div>
          <div>
            <dt>Abierto a los asistentes con IA</dt>
            <dd>
              ChatGPT, Claude, Perplexity y Gemini pueden leer tu sitio, y les damos un resumen de tu tienda pensado
              para ellos.
            </dd>
          </div>
        </dl>
        <p className={styles.panel}>Cada café o artículo que publicas en tu panel sale así, sin hacer nada más.</p>
      </div>
    </div>
  );
}
