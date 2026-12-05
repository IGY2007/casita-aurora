// Código de acceso: la conexión con GitHub (usuario, repositorio y token) empaquetada en un solo texto,
// para que otra persona entre a la app pegando una sola cosa. Contiene el token: se comparte en privado.
import type { ConfigGitHub } from './github';

const PREFIJO = 'CASITA-';

export function crearCodigoAcceso(config: ConfigGitHub): string {
  const json = JSON.stringify({ p: config.propietario, r: config.repositorio, t: config.token });
  const base64 = btoa(String.fromCharCode(...new TextEncoder().encode(json)));
  return PREFIJO + base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Busca el código dentro del texto pegado (puede ser el mensaje de WhatsApp entero); null si no hay uno válido.
export function leerCodigoAcceso(texto: string): ConfigGitHub | null {
  const encontrado = new RegExp(`${PREFIJO}([A-Za-z0-9_-]+)`, 'i').exec(texto);
  if (!encontrado?.[1]) return null;
  try {
    const base64 = encontrado[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
    const d = JSON.parse(json) as { p?: unknown; r?: unknown; t?: unknown };
    if (typeof d.p !== 'string' || typeof d.r !== 'string' || typeof d.t !== 'string') return null;
    return { propietario: d.p, repositorio: d.r, token: d.t };
  } catch {
    return null;
  }
}
