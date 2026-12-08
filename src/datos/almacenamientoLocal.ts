// Guarda en el navegador la configuración de GitHub y la última copia de los datos (para ver sin internet).
import type { ConfigGitHub } from './github';
import { normalizarDatos } from './migracion';
import type { Tema, TamañoLetra } from '../tema';
import type { BaseDatos, Persona } from './tipos';

const CLAVE_CONFIG = 'casita-aurora:config';
const CLAVE_DATOS = 'casita-aurora:datos';

// localStorage puede no existir (render estático) o fallar (modo privado): nunca debe romper la app.
function leer<T>(clave: string): T | null {
  try {
    const valor = globalThis.localStorage?.getItem(clave);
    return valor ? (JSON.parse(valor) as T) : null;
  } catch {
    return null;
  }
}

function escribir(clave: string, valor: unknown): void {
  try {
    if (valor === null) globalThis.localStorage?.removeItem(clave);
    else globalThis.localStorage?.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento local la app sigue funcionando, solo que sin copia offline.
  }
}

export const leerConfig = () => leer<ConfigGitHub>(CLAVE_CONFIG);
export const guardarConfig = (config: ConfigGitHub | null) => escribir(CLAVE_CONFIG, config);

export const leerCopiaDatos = (): BaseDatos | null => {
  const copia = leer<unknown>(CLAVE_DATOS);
  return copia === null ? null : normalizarDatos(copia);
};
export const guardarCopiaDatos = (datos: BaseDatos | null) => escribir(CLAVE_DATOS, datos);

// Preferencias de este celular (no se comparten): quién lo usa y si ya vio la guía de la app.
export interface Preferencias {
  persona?: Persona; // se elige sola al fichar y al cargar una jornada
  tourVisto?: boolean;
  tema?: Tema; // claro, oscuro o según el celular (tema.ts lo lee al abrir la app)
  letra?: TamañoLetra; // tamaño de letra de toda la app
}

const CLAVE_PREFERENCIAS = 'casita-aurora:preferencias';

export const leerPreferencias = (): Preferencias => leer<Preferencias>(CLAVE_PREFERENCIAS) ?? {};
export const guardarPreferencias = (cambios: Preferencias) => escribir(CLAVE_PREFERENCIAS, { ...leerPreferencias(), ...cambios });
