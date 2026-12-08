// Sistema de diseño: claro con negro como el logo (o modo oscuro), acento verde-aurora.
// El tema y el tamaño de letra se eligen por celular en /ajustes y se leen una sola vez al abrir la app:
// al cambiarlos la app se recarga (así todos los estilos, incluso los calculados al importar, quedan iguales).
import type { ViewStyle } from 'react-native';

export const TEMAS = ['Automático', 'Claro', 'Oscuro'] as const;
export type Tema = (typeof TEMAS)[number];

export const TAMAÑOS_LETRA = ['Normal', 'Grande', 'Muy grande'] as const;
export type TamañoLetra = (typeof TAMAÑOS_LETRA)[number];

const ESCALAS: Record<TamañoLetra, number> = { Normal: 1, Grande: 1.15, 'Muy grande': 1.3 };

// Misma clave que las preferencias de almacenamientoLocal.ts (se lee acá directo para no crear un ciclo de imports).
function leerApariencia(): { tema: Tema; letra: TamañoLetra } {
  try {
    const crudo = globalThis.localStorage?.getItem('casita-aurora:preferencias');
    const p = (crudo ? JSON.parse(crudo) : {}) as { tema?: Tema; letra?: TamañoLetra };
    return {
      tema: p.tema && TEMAS.includes(p.tema) ? p.tema : 'Automático',
      letra: p.letra && TAMAÑOS_LETRA.includes(p.letra) ? p.letra : 'Normal',
    };
  } catch {
    return { tema: 'Automático', letra: 'Normal' };
  }
}

export const apariencia = leerApariencia();

function sistemaOscuro(): boolean {
  try {
    return globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

export const esOscuro = apariencia.tema === 'Oscuro' || (apariencia.tema === 'Automático' && sistemaOscuro());

const claro = {
  fondo: '#F6F5F1',
  tarjeta: '#FFFFFF',
  texto: '#111111',
  textoSecundario: '#6B6B6B',
  textoTenue: '#A3A19B',
  borde: '#E6E4DE',
  acento: '#2BB39A',
  acentoSuave: '#E3F5F0',
  peligro: '#D9534F',
  peligroSuave: '#FBEAEA',
  advertencia: '#E0A100',
  advertenciaSuave: '#FDF4DC',
  // Texto sobre un fondo `texto` (chips elegidos, botón principal, botón flotante, avisos).
  sobreTexto: '#FFFFFF',
  // Texto sobre el acento verde.
  sobreAcento: '#FFFFFF',
  // Tarjetas destacadas oscuras (totales de Inicio, Etapas, "Lo próximo").
  destacado: '#111111',
  sobreDestacado: '#FFFFFF',
  sobreDestacadoSecundario: '#A8A8A8',
  sobreDestacadoTenue: '#8A8A8A',
  lineaDestacado: '#2A2A2A',
  // Capa que oscurece la pantalla detrás de un diálogo o de la guía.
  velo: 'rgba(0,0,0,0.35)',
  veloFuerte: 'rgba(0,0,0,0.55)',
};

const oscuro: typeof claro = {
  fondo: '#0E1111',
  tarjeta: '#1A1E1D',
  texto: '#F2F2EF',
  textoSecundario: '#A6ABA9',
  textoTenue: '#6C7270',
  borde: '#2C3230',
  acento: '#34C3A8',
  acentoSuave: '#16332D',
  peligro: '#F0716C',
  peligroSuave: '#3A1F1E',
  advertencia: '#F2B731',
  advertenciaSuave: '#3A3017',
  sobreTexto: '#111111',
  sobreAcento: '#FFFFFF',
  destacado: '#242B29',
  sobreDestacado: '#FFFFFF',
  sobreDestacadoSecundario: '#A8B0AD',
  sobreDestacadoTenue: '#8A928F',
  lineaDestacado: '#3A4441',
  velo: 'rgba(0,0,0,0.6)',
  veloFuerte: 'rgba(0,0,0,0.7)',
};

export const colores = esOscuro ? oscuro : claro;

// Tamaño de letra según la preferencia (Normal, Grande, Muy grande). Usar siempre: fontSize: tam(16).
const escala = ESCALAS[apariencia.letra];
export const tam = (n: number) => Math.round(n * escala);

export const radios = { tarjeta: 16, campo: 12, chip: 999 } as const;

export const espacio = (n: number) => n * 4;

export const sombra: ViewStyle = {
  shadowColor: '#000',
  shadowOpacity: esOscuro ? 0.3 : 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
};

export const texto = {
  titulo: { fontSize: tam(28), fontWeight: '700', color: colores.texto, letterSpacing: -0.5 },
  subtitulo: { fontSize: tam(17), fontWeight: '600', color: colores.texto },
  montoGrande: { fontSize: tam(32), fontWeight: '600', color: colores.texto, letterSpacing: -0.5 },
  monto: { fontSize: tam(16), fontWeight: '600', color: colores.texto },
  cuerpo: { fontSize: tam(16), color: colores.texto },
  secundario: { fontSize: tam(14), color: colores.textoSecundario },
  etiqueta: { fontSize: tam(12), fontWeight: '600', color: colores.textoSecundario, letterSpacing: 0.8, textTransform: 'uppercase' },
} as const;
