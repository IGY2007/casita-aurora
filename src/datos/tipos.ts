// Estructura de datos.json (repositorio privado de GitHub).
// v6: lista de compras (en_lista en materiales y compras_extra). v7: orden de la lista de compras.
// Los valores permitidos salen de la hoja "Config" del Excel.

export const MONEDAS = ['ARS', 'USD', 'EUR', 'NOK'] as const;
export type Moneda = (typeof MONEDAS)[number];

export const ESTADOS_GASTO = ['Pendiente', 'Comprado', 'Instalado'] as const;
export type EstadoGasto = (typeof ESTADOS_GASTO)[number];

export const PERSONAS = ['Papá', 'Julius', 'Changa / contratado', 'Otro'] as const;
export type Persona = (typeof PERSONAS)[number];

export const TIPOS_HORA = ['Propio (sin costo)', 'Changa / contratado'] as const;
export type TipoHora = (typeof TIPOS_HORA)[number];

// Cómo se cobra una changa: por horas (costo a mano) o por jornal (día completo / medio día).
export const MODALIDADES_HORA = ['Por horas', 'Día completo', 'Medio día'] as const;
export type ModalidadHora = (typeof MODALIDADES_HORA)[number];

export const ESTADOS_PAGO = ['Pendiente', 'Pagado'] as const;

export const DESTINATARIOS = ['Papá', 'Mamá', 'Ambos', 'Otro'] as const;
export type Destinatario = (typeof DESTINATARIOS)[number];

export const METODOS_ENVIO = ['Transferencia bancaria', 'Western Union', 'Efectivo (viaje)', 'Otro'] as const;
export type MetodoEnvio = (typeof METODOS_ENVIO)[number];

export const PARA_QUE = [
  'Materiales',
  'Changas / mano de obra',
  'Gastos varios de obra',
  'Varios (ver observaciones)',
  'Otro',
] as const;
export type ParaQue = (typeof PARA_QUE)[number];

// Sugerencias de unidades; la unidad es texto libre.
export const UNIDADES_SUGERIDAS = [
  'kg', 'm', 'm²', 'm³', 'unidad', 'litro', 'bolsa', 'rollo', 'placa', 'caja', 'global', 'set',
] as const;

// Etapa de obra de la lista de materiales. El orden del arreglo es el orden de las etapas (sin fechas).
export interface Etapa {
  id: string;
  nombre: string;
  notas: string | null;
}

// Material de la lista por etapa. El total estimado es cantidad × precio unitario, en su moneda;
// los totales de etapas se convierten a USD con tipos_cambio.
export interface MaterialLista {
  id: string;
  etapa_id: string;
  grupo: string | null; // subgrupo dentro de la etapa, ej. "Cimientos", "Cañerías enterradas"
  nombre: string;
  cantidad: number | null;
  unidad: string | null;
  precio_unitario: number | null; // estimado, en `moneda`
  moneda: Moneda;
  observaciones: string | null;
  comprado: boolean;
  // "Ya disponible": se muestra en la lista pero no suma a los totales
  disponible: boolean;
  // Gasto creado al marcarlo como comprado, para no volver a preguntar
  gasto_id: string | null;
  // Agregado a la lista de compras (pestaña Gastos → Lista de compras)
  en_lista: boolean;
}

// Algo para comprar que no está en la lista de materiales (ej. "Clavos"), en la lista de compras.
export interface CompraExtra {
  id: string;
  texto: string;
}

// Prioridad de una tarea: dentro de cada etapa, primero las de prioridad alta.
export const PRIORIDADES = ['Alta', 'Media', 'Baja'] as const;
export type Prioridad = (typeof PRIORIDADES)[number];

// Tarea por hacer, de una etapa (o general, sin etapa). El orden del arreglo es el orden dentro de su prioridad.
export interface Tarea {
  id: string;
  etapa_id: string | null;
  texto: string;
  prioridad: Prioridad;
  hecha: boolean;
}

// Foto del avance de la obra. La imagen (JPEG achicado) se guarda aparte en el repo privado, en `archivo`.
export interface Foto {
  id: string;
  fecha: string; // ISO AAAA-MM-DD
  etapa_id: string | null;
  descripcion: string | null;
  archivo: string; // ruta en el repositorio de datos, ej. "fotos/2026-12/<id>.jpg"
}

// Pausa dentro de una jornada fichada; no cuenta como horas trabajadas.
export interface Descanso {
  inicio: string; // fecha y hora ISO
  fin: string | null; // null mientras dura
}

// Jornada fichada (punch in / punch out) todavía no registrada en horas_trabajo.
export interface Fichaje {
  id: string;
  persona: Persona;
  inicio: string; // fecha y hora ISO
  fin: string | null;
  descansos: Descanso[];
}

export interface Gasto {
  id: string;
  fecha: string; // ISO AAAA-MM-DD
  categoria: string; // nombre de una Etapa (u "Otros")
  material: string;
  descripcion: string | null;
  cantidad: number | null;
  unidad: string | null;
  monto: number;
  moneda: Moneda;
  precio_unitario?: number | null; // opcional, en la misma moneda que el monto
  proveedor: string | null;
  estado: EstadoGasto | null;
  notas: string | null;
}

export interface HoraTrabajo {
  id: string;
  fecha: string;
  persona: Persona;
  etapa_id: string | null; // etapa de obra en la que se trabajó
  tarea: string | null;
  tipo: TipoHora;
  modalidad: ModalidadHora;
  horas: number;
  tarifa_hora: number | null;
  costo: number;
  moneda: Moneda;
  pagado: boolean; // solo tiene sentido en changas
  observaciones: string | null;
}

export interface Transferencia {
  id: string;
  fecha: string;
  destinatario: Destinatario;
  monto_enviado: number;
  moneda_enviada: Moneda;
  monto_recibido: number | null;
  moneda_recibida: Moneda | null;
  metodo_envio: MetodoEnvio | null;
  para_que: ParaQue | null;
  observaciones: string | null;
}

export interface TipoCambio {
  moneda: Exclude<Moneda, 'ARS'>;
  // Cuántos ARS vale 1 unidad de la moneda. null hasta que lo cargues a mano.
  ars_por_unidad: number | null;
  actualizado: string | null;
}

// Dólar de referencia para la cotización automática (nombres de dolarapi.com).
export const CASAS_DOLAR = ['blue', 'oficial', 'bolsa'] as const;
export type CasaDolar = (typeof CASAS_DOLAR)[number];
export const NOMBRES_CASA_DOLAR: Record<CasaDolar, string> = { blue: 'Blue', oficial: 'Oficial', bolsa: 'MEP' };

export interface ConfigCotizacion {
  automatica: boolean; // actualizar los tipos de cambio una vez por día al abrir la app
  dolar: CasaDolar;
}

// Precio del jornal (día completo); el medio día es la mitad.
export interface Jornal {
  monto: number;
  moneda: Moneda;
}

// Categoría para gastos que no corresponden a ninguna etapa.
export const CATEGORIA_OTROS = 'Otros';

export interface BaseDatos {
  version: 7;
  etapas: Etapa[];
  etapa_actual_id: string | null; // etapa en la que se está trabajando ahora
  materiales: MaterialLista[];
  tareas: Tarea[];
  fotos: Foto[];
  imprevistos_porcentaje: number;
  gastos: Gasto[];
  horas_trabajo: HoraTrabajo[];
  transferencias: Transferencia[];
  tipos_cambio: TipoCambio[];
  cotizacion: ConfigCotizacion;
  jornal: Jornal;
  fichajes: Fichaje[];
  compras_extra: CompraExtra[]; // lo de la lista de compras que no es un material de la lista
  orden_compras: string[]; // ids (materiales y compras_extra) en el orden elegido en la lista de compras
}

// Formato anterior (v1), solo para migrar copias viejas.
export interface BaseDatosV1 {
  version: 1;
  presupuesto_categorias: { nombre: string; presupuesto_usd: number; es_imprevistos: boolean }[];
  gastos: Gasto[];
  horas_trabajo: Partial<HoraTrabajo>[];
  transferencias: Transferencia[];
  tipos_cambio: TipoCambio[];
}
