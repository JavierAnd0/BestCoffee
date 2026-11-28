/**
 * Correo real de "pedido despachado" para la demo de la landing.
 *
 * Es el HTML que genera la plantilla del backend (bestcoffe-Backend,
 * src/modules/mail/layout.ts → renderEmail) para el pedido de ejemplo #10428,
 * con marcadores donde van el nombre de la tienda, su dominio y sus colores. Si
 * cambia la plantilla del backend, hay que volver a generarlo.
 */
const TEMPLATE = "<!doctype html>\n<html lang=\"es\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"color-scheme\" content=\"light\">\n<meta name=\"supported-color-schemes\" content=\"light\">\n<title>Tu café ya salió</title>\n</head>\n<body style=\"margin:0; padding:0; background:#EFE6D8;\">\n<div style=\"display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;\">Ya puedes seguir tu envío.</div>\n<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background:#EFE6D8;\">\n  <tr><td align=\"center\" style=\"padding:36px 12px 40px;\">\n    <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"max-width:560px;\">\n      <tr><td style=\"background:#FFFCF6; border:1px solid #E3D6C3;\">\n        <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\">\n          <tr><td style=\"height:6px; background:#2A1D15; font-size:0; line-height:0;\">&nbsp;</td></tr>\n          <tr><td align=\"center\" style=\"padding:36px 32px 0;\">\n            <a href=\"https://__DOMINIO__\" style=\"text-decoration:none;\"><span style=\"font-family:Georgia, 'Times New Roman', Times, serif; font-size:30px; line-height:1.1; letter-spacing:4px; text-transform:uppercase; color:#2A1D15;\">__NOMBRE__</span></a>\n            <div style=\"margin-top:10px; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:10px; letter-spacing:2.6px; text-transform:uppercase; color:#8C7B6B;\">Café de especialidad</div>\n          </td></tr>\n          <tr><td style=\"padding:28px 32px 0;\">\n            <div style=\"border-top:1px solid #2A1D15; height:3px; border-bottom:1px solid #2A1D15; font-size:0; line-height:0;\">&nbsp;</div>\n          </td></tr>\n          <tr><td style=\"padding:36px 40px 40px;\">\n            <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\">\n              <tr><td align=\"center\" style=\"padding:0 0 12px; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:11px; font-weight:700; letter-spacing:2.4px; text-transform:uppercase; color:__ACENTO__;\">En camino</td></tr>\n              <tr><td align=\"center\" style=\"padding:0 0 24px; font-family:Georgia, 'Times New Roman', Times, serif; font-size:32px; line-height:1.2; font-weight:normal; color:#2A1D15;\">Tu café ya salió</td></tr>\n          <tr><td style=\"padding:4px 0 28px;\">\n            <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"border-top:1px solid #E3D6C3; border-bottom:1px solid #E3D6C3;\">\n              <tr>\n                <td align=\"center\" valign=\"top\" style=\"padding:14px 6px; \">\n                  <div style=\"font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:10px; letter-spacing:1.8px; text-transform:uppercase; color:#8C7B6B;\">Pedido</div>\n                  <div style=\"margin-top:6px; font-family:Georgia, 'Times New Roman', Times, serif; font-size:17px; color:#2A1D15;\">#10428</div>\n                </td>\n                <td align=\"center\" valign=\"top\" style=\"padding:14px 6px; border-left:1px solid #E3D6C3;\">\n                  <div style=\"font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:10px; letter-spacing:1.8px; text-transform:uppercase; color:#8C7B6B;\">Despachado</div>\n                  <div style=\"margin-top:6px; font-family:Georgia, 'Times New Roman', Times, serif; font-size:17px; color:#2A1D15;\">28 nov. 2026</div>\n                </td>\n              </tr>\n            </table>\n          </td></tr>\n              <tr><td><p style=\"margin:0 0 20px; text-align:center; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:16px; line-height:1.65; color:#4B3B30;\">Hola, María, tu pedido salió de nuestro tostadero. Con el botón puedes ver por dónde va.</p></td></tr>\n          <tr><td align=\"center\" style=\"padding:8px 0 8px;\">\n            <table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\"><tr>\n              <td style=\"background:__BOTON__; border-radius:2px;\">\n                <a href=\"https://__DOMINIO__\" style=\"display:inline-block; padding:15px 30px; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:12px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#FFFFFF; text-decoration:none;\">Rastrear envío</a>\n              </td>\n            </tr></table>\n          </td></tr><tr><td align=\"center\" style=\"padding:12px 0 0; font-family:Georgia, 'Times New Roman', Times, serif; font-style:italic; font-size:16px; color:#4B3B30;\">— El equipo de __NOMBRE__</td></tr>\n          <tr><td style=\"padding:28px 0 0;\">\n            <div style=\"border-top:1px solid #E3D6C3; padding-top:18px; text-align:center; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:13px; line-height:1.6; color:#8C7B6B;\"><p style=\"margin:0 0 6px;\">¿Dudas? Escríbenos a <a href=\"mailto:hola@__DOMINIO__\" style=\"color:#2A1D15; text-decoration:underline;\">hola@__DOMINIO__</a>.</p></div>\n          </td></tr>\n            </table>\n          </td></tr>\n        </table>\n      </td></tr>\n      <tr><td align=\"center\" style=\"padding:22px 8px 0; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:11px; line-height:1.7; letter-spacing:0.4px; color:#8C7B6B;\">\n        <a href=\"https://__DOMINIO__\" style=\"color:#8C7B6B; text-decoration:none;\">__NOMBRE__ · __DOMINIO__</a> · Hecho con Bestkofi\n      </td></tr>\n    </table>\n  </td></tr>\n</table>\n</body>\n</html>";

const HEX = /^#[0-9a-f]{6}$/i;

function luminance(hex: string): number {
  const ch = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Igual que el backend: oscurece el color hasta que se lea sobre el papel. */
function darkenUntil(hex: string, bg: string, min: number): string {
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  let out = hex;
  for (let i = 0; i < 20 && contrast(out, bg) < min; i++) {
    rgb = rgb.map((c) => Math.round(c * 0.9));
    out = `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
  }
  return out;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** HTML del correo con el nombre, el dominio y el color de la tienda. */
export function shippingEmailHtml({ name, domain, accent }: { name: string; domain: string; accent: string }): string {
  const color = HEX.test(accent) ? accent : "#b85c32";
  return TEMPLATE.split("__NOMBRE__")
    .join(escapeHtml(name))
    .split("__DOMINIO__")
    .join(escapeHtml(domain))
    .split("__ACENTO__")
    .join(darkenUntil(color, "#FFFCF6", 4.5))
    .split("__BOTON__")
    .join(contrast(color, "#FFFFFF") >= 4.5 ? color : "#3B2A1F");
}
