"use client";

import { useActionState } from "react";
import { DEMO_FEATURES, type DemoKey, type DemoState } from "@/lib/demo-plan";
import { requestStoreAction, type StoreRequestState } from "@/lib/actions/platform-request";
import styles from "./landing.module.css";

/**
 * Contacto escrito como una carta que el visitante completa: los campos van
 * dentro de la frase y lo que armó en "Arma tu sitio" ya aparece escrito en
 * ella. Se envía por correo a la plataforma (requestStoreAction).
 */

/** Cómo se nombra cada función dentro de la frase. */
const IN_SENTENCE: Partial<Record<DemoKey, string>> = { blog: "blog" };

const list = new Intl.ListFormat("es-CO", { style: "long", type: "conjunction" });

export function ContactForm({ state, labels }: { state: DemoState; labels: Record<string, string> }) {
  const [result, dispatch, pending] = useActionState<StoreRequestState | null, FormData>(requestStoreAction, null);
  const on = DEMO_FEATURES.filter((f) => state[f.key]);
  const wish = on.length
    ? `un sitio con ${list.format(on.map((f) => IN_SENTENCE[f.key] ?? (labels[f.key] ?? f.label).toLowerCase()))}`
    : "una página para mi marca";

  if (result?.success) {
    return (
      <div className={styles.letterDone} role="status">
        <p className={styles.letterDoneTitle}>Recibimos tu carta.</p>
        <p>Te escribimos al correo que dejaste para hablar de tu café y de tu sitio.</p>
      </div>
    );
  }

  return (
    <form action={dispatch} className={styles.letter}>
      {on.map((f) => (
        <input key={f.key} type="hidden" name="features" value={f.key} />
      ))}
      <p className={styles.letterText}>
        Hola, soy{" "}
        <input
          className={styles.blank}
          name="name"
          required
          maxLength={120}
          autoComplete="name"
          aria-label="Tu nombre"
          placeholder="tu nombre"
          size={11}
        />{" "}
        de{" "}
        <span className={styles.keep}>
          <input
            className={styles.blank}
            name="cafe"
            required
            maxLength={120}
            autoComplete="organization"
            aria-label="Tu café o tostadora"
            placeholder="tu café o tostadora"
            size={17}
          />,
        </span>{" "}
        en{" "}
        <span className={styles.keep}>
          <input
            className={styles.blank}
            name="city"
            maxLength={120}
            autoComplete="address-level2"
            aria-label="Ciudad (opcional)"
            placeholder="tu ciudad"
            size={9}
          />.
        </span>{" "}
        Quiero <strong className={styles.letterWish}>{wish}</strong>
        {"\u00a0"}
        <span className={styles.keep}>
          <a className={styles.letterChange} href="#arma">
            (cambiar)
          </a>
          .
        </span>{" "}
        Pueden escribirme a{" "}
        <input
          className={styles.blank}
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          aria-label="Tu correo"
          placeholder="tu correo"
          size={14}
        />{" "}
        o al WhatsApp{" "}
        <span className={styles.keep}>
          <input
            className={styles.blank}
            name="phone"
            type="tel"
            maxLength={120}
            autoComplete="tel"
            aria-label="WhatsApp o teléfono (opcional)"
            placeholder="opcional"
            size={9}
          />
          .
        </span>
      </p>
      <label className={styles.letterMore}>
        <span>¿Algo más que debamos saber?</span>
        <textarea name="message" rows={2} maxLength={3000} placeholder="Opcional" />
      </label>
      <label className={styles.trap} aria-hidden="true">
        Sitio web
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      {result?.error && (
        <p className={styles.formError} role="alert">
          {result.error}
        </p>
      )}
      <button type="submit" className={styles.btnDark} disabled={pending}>
        {pending ? "Enviando…" : "Enviar carta"}
      </button>
    </form>
  );
}
