// Lleva cualquier versión de datos.json (o de la copia local) al formato actual (v7).
import { nuevoId } from './formato';
import { ordenarPorPrioridad } from './tareas';
import type { BaseDatos, BaseDatosV1, Fichaje, HoraTrabajo, MaterialLista, Tarea } from './tipos';

// v2 guardaba el precio estimado siempre en USD (precio_unitario_usd); v3 guarda precio + moneda.
type MaterialGuardado = Partial<MaterialLista> & { precio_unitario_usd?: number | null };

function normalizarMaterial(m: MaterialGuardado): MaterialLista {
  const { precio_unitario_usd, ...resto } = m;
  return {
    ...(resto as MaterialLista),
    precio_unitario: m.precio_unitario !== undefined ? m.precio_unitario : (precio_unitario_usd ?? null),
    moneda: m.moneda ?? 'USD',
    en_lista: m.en_lista ?? false, // v5 no tenía lista de compras
  };
}

// v3 no tenía etapa, modalidad ni estado de pago: las jornadas viejas se anotaban con lo ya pagado.
function normalizarHora(h: Partial<HoraTrabajo>): HoraTrabajo {
  return {
    ...(h as HoraTrabajo),
    etapa_id: h.etapa_id ?? null,
    modalidad: h.modalidad ?? 'Por horas',
    pagado: h.pagado ?? true,
  };
}

function normalizarFichaje(f: Partial<Fichaje>): Fichaje {
  return { ...(f as Fichaje), descansos: f.descansos ?? [] };
}

// v4 no tenía prioridad en las tareas.
function normalizarTarea(t: Partial<Tarea>): Tarea {
  return { ...(t as Tarea), etapa_id: t.etapa_id ?? null, prioridad: t.prioridad ?? 'Media' };
}

export function normalizarDatos(crudo: unknown): BaseDatos {
  const d = crudo as Partial<BaseDatos> | BaseDatosV1;

  // v1 tenía categorías con presupuesto fijo; pasan a ser etapas sin materiales.
  const v1 = d.version === 1 ? (d as BaseDatosV1) : null;
  const v = (v1 ? {} : d) as Omit<Partial<BaseDatos>, 'materiales' | 'horas_trabajo' | 'fichajes' | 'tareas'> & {
    materiales?: MaterialGuardado[];
    tareas?: Partial<Tarea>[];
    horas_trabajo?: Partial<HoraTrabajo>[];
    fichajes?: Partial<Fichaje>[];
  };

  // Campos faltantes (archivo editado a mano o versión anterior) toman valores por defecto.
  return {
    version: 7,
    etapas: v1
      ? v1.presupuesto_categorias.filter((c) => !c.es_imprevistos).map((c) => ({ id: nuevoId(), nombre: c.nombre, notas: null }))
      : (v.etapas ?? []),
    etapa_actual_id: v.etapa_actual_id ?? null,
    materiales: (v.materiales ?? []).map(normalizarMaterial),
    // Hasta v5 el orden era etapa → prioridad; desde v6 el arreglo es el orden de procedimiento y arranca así.
    tareas: (d.version ?? 0) < 6 ? ordenarPorPrioridad(v.etapas ?? [], (v.tareas ?? []).map(normalizarTarea)) : (v.tareas ?? []).map(normalizarTarea),
    fotos: v.fotos ?? [],
    imprevistos_porcentaje: v.imprevistos_porcentaje ?? 10,
    gastos: v1?.gastos ?? v.gastos ?? [],
    horas_trabajo: (v1?.horas_trabajo ?? v.horas_trabajo ?? []).map(normalizarHora),
    transferencias: v1?.transferencias ?? v.transferencias ?? [],
    tipos_cambio: v1?.tipos_cambio ?? v.tipos_cambio ?? [],
    cotizacion: v.cotizacion ?? { automatica: true, dolar: 'blue' },
    jornal: v.jornal ?? { monto: 50, moneda: 'USD' },
    fichajes: (v.fichajes ?? []).map(normalizarFichaje),
    compras_extra: v.compras_extra ?? [],
    orden_compras: v.orden_compras ?? [],
  };
}
