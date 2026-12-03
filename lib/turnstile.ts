// Token del widget de Turnstile (components/ui/turnstile.tsx) para reenviarlo a
// la API, que lo verifica con Cloudflare. Sin widget (desarrollo) no va nada.

/** `{ turnstileToken }` para mezclar en el cuerpo de la petición, o `{}`. */
export function turnstileField(formData: FormData): { turnstileToken?: string } {
  const token = String(formData.get("cf-turnstile-response") ?? "").trim();
  return token ? { turnstileToken: token.slice(0, 2048) } : {};
}
