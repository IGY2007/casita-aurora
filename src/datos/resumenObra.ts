// Resumen completo de la obra (para la pantalla /resumen-obra y el informe exportado):
// período, plata, etapas, trabajo por persona, gasto por mes, compras más grandes y transferencias.
import {
  aARS,
  calcularLista,
  calcularPorPagar,
  calcularResumen,
  calcularTrabajoEtapa,
  esChanga,
  sumarARS,
  type Resumen,
  type ResumenLista,
  type Total,
  type TrabajoEtapa,
} from './calculos';
import { formatoMoneda } from './formato';
import type { BaseDatos, Gasto, Persona } from './tipos';

export interface EtapaObra {
  numero: number;
  nombre: string;
  actual: boolean;
  estimadoUSD: number; // estimado original de la lista
  proyectadoUSD: number; // pagado + estimado de lo pendiente + otros gastos
  gastadoRealUSD: number | null;
  comprados: number;
  aComprar: number;
  tareasHechas: number;
  tareas: number;
  trabajo: TrabajoEtapa;
}

export interface PersonaObra {
  persona: Persona;
  jornadas: number;
  dias: number; // fechas distintas trabajadas
  horas: number;
  horasPropias: number;
  costo: Total; // changas, en ARS
  porPagar: string | null; // ej. "US$ 75 + $ 40.000"
}

export interface MesObra {
  mes: string; // AAAA-MM
  materiales: number; // ARS
  manoDeObra: number; // ARS
}

export interface ResumenObra {
  generado: string; // fecha y hora ISO
  inicio: string | null; // primera fecha registrada
  fin: string | null; // última fecha registrada
  diasCalendario: number;
  diasTrabajados: number;
  resumen: Resumen;
  lista: ResumenLista;
  etapas: EtapaObra[];
  personas: PersonaObra[];
  meses: MesObra[];
  topGastos: { gasto: Gasto; ars: number | null }[];
  proveedores: { nombre: string; ars: number; compras: number }[];
  materialesComprados: number;
  materialesTotal: number;
  tareasHechas: number;
  tareasTotal: number;
  horasTotales: number;
  promedioHorasJornada: number;
  costoPromedioJornadaARS: number | null;
}

const diasEntre = (desde: string, hasta: string) => Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86400000) + 1;

export function calcularResumenObra(datos: BaseDatos): ResumenObra {
  const tipos = datos.tipos_cambio;
  const resumen = calcularResumen(datos);
  const lista = calcularLista(datos);
  const horas = datos.horas_trabajo;

  const fechas = [...datos.gastos.map((g) => g.fecha), ...horas.map((h) => h.fecha), ...datos.transferencias.map((t) => t.fecha)].sort();
  const inicio = fechas[0] ?? null;
  const fin = fechas[fechas.length - 1] ?? null;

  const etapas: EtapaObra[] = lista.etapas.map((r) => {
    const tareas = datos.tareas.filter((t) => t.etapa_id === r.etapa.id);
    return {
      numero: r.numero,
      nombre: r.etapa.nombre,
      actual: datos.etapa_actual_id === r.etapa.id,
      estimadoUSD: r.estimadoOriginal,
      proyectadoUSD: r.subtotal,
      gastadoRealUSD: r.gastadoRealUSD,
      comprados: r.comprados,
      aComprar: r.aComprar,
      tareasHechas: tareas.filter((t) => t.hecha).length,
      tareas: tareas.length,
      trabajo: calcularTrabajoEtapa(datos, r.etapa.id),
    };
  });

  const deudas = calcularPorPagar(horas);
  const personas: PersonaObra[] = [...new Set(horas.map((h) => h.persona))].map((persona) => {
    const suyas = horas.filter((h) => h.persona === persona);
    const deuda = deudas.find((d) => d.persona === persona);
    return {
      persona,
      jornadas: suyas.length,
      dias: new Set(suyas.map((h) => h.fecha)).size,
      horas: suyas.reduce((s, h) => s + h.horas, 0),
      horasPropias: suyas.filter((h) => !esChanga(h)).reduce((s, h) => s + h.horas, 0),
      costo: sumarARS(suyas.filter(esChanga).map((h) => ({ monto: h.costo, moneda: h.moneda })), tipos),
      porPagar: deuda ? deuda.porMoneda.map((m) => formatoMoneda(m.monto, m.moneda)).join(' + ') : null,
    };
  });

  const meses = new Map<string, MesObra>();
  const mesDe = (fecha: string) => {
    const clave = fecha.slice(0, 7);
    const mes = meses.get(clave) ?? { mes: clave, materiales: 0, manoDeObra: 0 };
    meses.set(clave, mes);
    return mes;
  };
  for (const g of datos.gastos) mesDe(g.fecha).materiales += aARS(g.monto, g.moneda, tipos) ?? 0;
  for (const h of horas.filter(esChanga)) mesDe(h.fecha).manoDeObra += aARS(h.costo, h.moneda, tipos) ?? 0;

  const topGastos = datos.gastos
    .map((gasto) => ({ gasto, ars: aARS(gasto.monto, gasto.moneda, tipos) }))
    .sort((a, b) => (b.ars ?? 0) - (a.ars ?? 0))
    .slice(0, 5);

  const proveedores = new Map<string, { nombre: string; ars: number; compras: number }>();
  for (const g of datos.gastos) {
    if (!g.proveedor) continue;
    const p = proveedores.get(g.proveedor) ?? { nombre: g.proveedor, ars: 0, compras: 0 };
    p.ars += aARS(g.monto, g.moneda, tipos) ?? 0;
    p.compras += 1;
    proveedores.set(g.proveedor, p);
  }

  const aComprar = datos.materiales.filter((m) => !m.disponible);
  const changas = horas.filter(esChanga);
  const horasTotales = horas.reduce((s, h) => s + h.horas, 0);

  return {
    generado: new Date().toISOString(),
    inicio,
    fin,
    diasCalendario: inicio && fin ? diasEntre(inicio, fin) : 0,
    diasTrabajados: new Set(horas.map((h) => h.fecha)).size,
    resumen,
    lista,
    etapas,
    personas,
    meses: [...meses.values()].sort((a, b) => a.mes.localeCompare(b.mes)),
    topGastos,
    proveedores: [...proveedores.values()].sort((a, b) => b.ars - a.ars).slice(0, 5),
    materialesComprados: aComprar.filter((m) => m.comprado).length,
    materialesTotal: aComprar.length,
    tareasHechas: datos.tareas.filter((t) => t.hecha).length,
    tareasTotal: datos.tareas.length,
    horasTotales,
    promedioHorasJornada: horas.length ? horasTotales / horas.length : 0,
    costoPromedioJornadaARS: changas.length ? resumen.changas.ars / changas.length : null,
  };
}
