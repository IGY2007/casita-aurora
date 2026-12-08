// Cálculos del resumen y del presupuesto por etapa, con las mismas fórmulas que el Excel.
import type { BaseDatos, Etapa, Fichaje, Gasto, HoraTrabajo, MaterialLista, Moneda, Persona, TipoCambio } from './tipos';

interface MontoConMoneda {
  monto: number;
  moneda: Moneda;
}

export interface Total {
  ars: number;
  // true si algún monto en moneda extranjera no se pudo convertir por falta de tipo de cambio
  incompleto: boolean;
}

function tasa(tipos: TipoCambio[], moneda: Moneda): number | null {
  if (moneda === 'ARS') return 1;
  const t = tipos.find((x) => x.moneda === moneda)?.ars_por_unidad ?? null;
  return t && t > 0 ? t : null;
}

export function aARS(monto: number, moneda: Moneda, tipos: TipoCambio[]): number | null {
  const t = tasa(tipos, moneda);
  return t === null ? null : monto * t;
}

export function arsAUSD(ars: number, tipos: TipoCambio[]): number | null {
  const t = tasa(tipos, 'USD');
  return t === null ? null : ars / t;
}

export function usdAARS(usd: number, tipos: TipoCambio[]): number | null {
  const t = tasa(tipos, 'USD');
  return t === null ? null : usd * t;
}

export function sumarARS(montos: MontoConMoneda[], tipos: TipoCambio[]): Total {
  let ars = 0;
  let incompleto = false;
  for (const m of montos) {
    const convertido = aARS(m.monto, m.moneda, tipos);
    if (convertido === null) incompleto = true;
    else ars += convertido;
  }
  return { ars, incompleto };
}

// Lo que llegó en cada transferencia; si no se anotó lo recibido, se usa lo enviado.
function montoTransferencia(t: BaseDatos['transferencias'][number]): MontoConMoneda {
  return t.monto_recibido !== null && t.moneda_recibida !== null
    ? { monto: t.monto_recibido, moneda: t.moneda_recibida }
    : { monto: t.monto_enviado, moneda: t.moneda_enviada };
}

// --- Lista de materiales por etapa ---

// Total estimado de un material en SU moneda: cantidad × precio unitario (sin cantidad cuenta como 1).
export function totalMaterial(m: Pick<MaterialLista, 'cantidad' | 'precio_unitario'>): number {
  if (m.precio_unitario === null) return 0;
  return (m.cantidad ?? 1) * m.precio_unitario;
}

// Convierte un monto de cualquier moneda a USD pasando por pesos; null si falta un tipo de cambio.
export function aUSD(monto: number, moneda: Moneda, tipos: TipoCambio[]): number | null {
  if (moneda === 'USD') return monto;
  const ars = aARS(monto, moneda, tipos);
  return ars === null ? null : arsAUSD(ars, tipos);
}

// Total estimado de un material en USD (lo que usan los totales de etapas).
export function totalMaterialUSD(m: MaterialLista, tipos: TipoCambio[]): number | null {
  return aUSD(totalMaterial(m), m.moneda, tipos);
}

// Valor de un material en la etapa: si ya se compró y está vinculado a un gasto, cuenta lo pagado
// realmente (convertido a USD); si no, el precio estimado.
export interface ValorMaterial {
  material: MaterialLista;
  gasto: Gasto | undefined; // gasto vinculado (existente)
  estimadoUSD: number | null;
  realUSD: number | null; // solo si hay gasto vinculado
  valorUSD: number | null; // lo que suma a la etapa
}

export interface ResumenEtapa {
  etapa: Etapa;
  numero: number; // 1, 2, 3… según el orden
  // USD proyectado: lo pagado en lo comprado + lo estimado en lo pendiente + otros gastos de la etapa
  subtotal: number;
  estimadoOriginal: number; // USD, solo precios estimados de la lista
  // estimado − pagado en los materiales vinculados a gastos (positivo = ahorro)
  diferenciaComprados: number;
  fraccionDelTotal: number; // sobre el subtotal general
  acumulado: number; // USD, suma de esta etapa y las anteriores
  compradoUSD: number;
  pendienteUSD: number;
  comprados: number;
  aComprar: number;
  materiales: ValorMaterial[]; // los "a comprar" (sin los ya disponibles)
  otrosGastos: Gasto[]; // gastos de esta etapa que no están vinculados a ningún material
  otrosGastosUSD: number;
  gastadoReal: Total; // todos los gastos cargados con esta etapa como categoría, en ARS
  gastadoRealUSD: number | null;
  // true si algún monto está en una moneda sin tipo de cambio cargado (no suma)
  incompleto: boolean;
}

export interface ResumenLista {
  etapas: ResumenEtapa[];
  subtotalGeneral: number;
  estimadoOriginal: number;
  imprevistos: number;
  totalGeneral: number;
  incompleto: boolean;
}

export function calcularLista(datos: BaseDatos): ResumenLista {
  const tipos = datos.tipos_cambio;
  const gastosPorId = new Map(datos.gastos.map((g) => [g.id, g]));
  // Gastos que ya representan a un material de la lista (no se cuentan dos veces).
  const vinculados = new Set(datos.materiales.map((m) => m.gasto_id).filter((id): id is string => id !== null && gastosPorId.has(id)));

  const parciales = datos.etapas.map((etapa) => {
    let incompleto = false;
    const valores: ValorMaterial[] = datos.materiales
      .filter((m) => m.etapa_id === etapa.id && !m.disponible)
      .map((m) => {
        const gasto = m.gasto_id === null ? undefined : gastosPorId.get(m.gasto_id);
        const estimadoUSD = totalMaterialUSD(m, tipos);
        const realUSD = gasto ? aUSD(gasto.monto, gasto.moneda, tipos) : null;
        // Sin tipo de cambio para lo pagado, se usa el estimado (y se avisa).
        const valorUSD = gasto && realUSD !== null ? realUSD : estimadoUSD;
        if (valorUSD === null || (gasto && realUSD === null)) incompleto = true;
        return { material: m, gasto, estimadoUSD, realUSD, valorUSD };
      });

    const otrosGastos = datos.gastos.filter((g) => g.categoria === etapa.nombre && !vinculados.has(g.id));
    let otrosGastosUSD = 0;
    for (const g of otrosGastos) {
      const usd = aUSD(g.monto, g.moneda, tipos);
      if (usd === null) incompleto = true;
      else otrosGastosUSD += usd;
    }

    const suma = (vs: ValorMaterial[], campo: 'valorUSD' | 'estimadoUSD') => vs.reduce((s, v) => s + (v[campo] ?? 0), 0);
    const comprados = valores.filter((v) => v.material.comprado);
    const pendientes = valores.filter((v) => !v.material.comprado);
    const conGasto = valores.filter((v) => v.gasto && v.realUSD !== null);
    const gastadoReal = sumarARS(
      datos.gastos.filter((g) => g.categoria === etapa.nombre),
      tipos,
    );

    return {
      etapa,
      subtotal: suma(valores, 'valorUSD') + otrosGastosUSD,
      estimadoOriginal: suma(valores, 'estimadoUSD'),
      diferenciaComprados: conGasto.reduce((s, v) => s + ((v.estimadoUSD ?? 0) - (v.realUSD ?? 0)), 0),
      compradoUSD: suma(comprados, 'valorUSD') + otrosGastosUSD,
      pendienteUSD: suma(pendientes, 'valorUSD'),
      comprados: comprados.length,
      aComprar: valores.length,
      materiales: valores,
      otrosGastos,
      otrosGastosUSD,
      gastadoReal,
      gastadoRealUSD: arsAUSD(gastadoReal.ars, tipos),
      incompleto,
    };
  });
  const subtotalGeneral = parciales.reduce((s, e) => s + e.subtotal, 0);
  const imprevistos = (subtotalGeneral * datos.imprevistos_porcentaje) / 100;

  let acumulado = 0;
  const etapas = parciales.map((e, i) => {
    acumulado += e.subtotal;
    return {
      ...e,
      numero: i + 1,
      fraccionDelTotal: subtotalGeneral === 0 ? 0 : e.subtotal / subtotalGeneral,
      acumulado,
    };
  });

  return {
    etapas,
    subtotalGeneral,
    estimadoOriginal: etapas.reduce((s, e) => s + e.estimadoOriginal, 0),
    imprevistos,
    totalGeneral: subtotalGeneral + imprevistos,
    incompleto: etapas.some((e) => e.incompleto),
  };
}

// USD → EUR pasando por los tipos de cambio a pesos; null si falta alguno.
export function usdAEUR(usd: number, tipos: TipoCambio[]): number | null {
  const ars = usdAARS(usd, tipos);
  const tasaEUR = tasa(tipos, 'EUR');
  return ars === null || tasaEUR === null ? null : ars / tasaEUR;
}

export interface Resumen {
  materiales: Total;
  changas: Total;
  changasPendientes: Total; // changas todavía sin pagar (cuentan en el gasto, no en el saldo)
  gastoTotal: Total; // materiales + changas (celda C20 del Excel)
  enviado: Total;
  saldo: number; // enviado - pagado (celda C25): las changas sin pagar no se descuentan
  horasPropias: number;
  horasChangas: number;
  presupuestoUSD: number;
  materialesUSD: number | null;
  // % ejecutado = materiales / presupuesto (celda C10); null sin tipo de cambio USD
  fraccionEjecutada: number | null;
}

export function calcularResumen(datos: BaseDatos): Resumen {
  const tipos = datos.tipos_cambio;
  const materiales = sumarARS(datos.gastos, tipos);
  const deChangas = (hs: HoraTrabajo[]) => sumarARS(hs.map((h) => ({ monto: h.costo, moneda: h.moneda })), tipos);
  const changas = deChangas(datos.horas_trabajo.filter(esChanga));
  const changasPendientes = deChangas(datos.horas_trabajo.filter((h) => esChanga(h) && !h.pagado));
  const enviado = sumarARS(datos.transferencias.map(montoTransferencia), tipos);
  const gastoTotal = { ars: materiales.ars + changas.ars, incompleto: materiales.incompleto || changas.incompleto };
  const presupuestoUSD = calcularLista(datos).totalGeneral;
  const materialesUSD = arsAUSD(materiales.ars, tipos);

  return {
    materiales,
    changas,
    changasPendientes,
    gastoTotal,
    enviado,
    saldo: enviado.ars - (gastoTotal.ars - changasPendientes.ars),
    horasPropias: datos.horas_trabajo.filter((h) => h.tipo === 'Propio (sin costo)').reduce((s, h) => s + h.horas, 0),
    horasChangas: datos.horas_trabajo.filter((h) => h.tipo === 'Changa / contratado').reduce((s, h) => s + h.horas, 0),
    presupuestoUSD,
    materialesUSD,
    fraccionEjecutada: materialesUSD === null || presupuestoUSD === 0 ? null : materialesUSD / presupuestoUSD,
  };
}

// --- Horas de trabajo ---

// Milisegundos de descanso de un fichaje (el descanso en curso cuenta hasta `ahora`).
export function msDescanso(f: Fichaje, ahora: number = Date.now()): number {
  return f.descansos.reduce((s, d) => s + ((d.fin ? new Date(d.fin).getTime() : ahora) - new Date(d.inicio).getTime()), 0);
}

// Milisegundos trabajados: de la entrada a la salida (o a `ahora`) menos los descansos.
export function msTrabajados(f: Fichaje, ahora: number = Date.now()): number {
  const fin = f.fin ? new Date(f.fin).getTime() : ahora;
  return Math.max(0, fin - new Date(f.inicio).getTime() - msDescanso(f, ahora));
}

export function enDescanso(f: Fichaje): boolean {
  return f.fin === null && f.descansos.some((d) => d.fin === null);
}

export const esChanga = (h: HoraTrabajo) => h.tipo === 'Changa / contratado';

// Changas sin pagar de una persona, con el total por moneda (no se mezclan monedas).
export interface DeudaPersona {
  persona: Persona;
  jornadas: HoraTrabajo[];
  porMoneda: MontoConMoneda[];
}

export function calcularPorPagar(horas: HoraTrabajo[]): DeudaPersona[] {
  const deudas = new Map<Persona, DeudaPersona>();
  for (const h of horas) {
    if (!esChanga(h) || h.pagado || h.costo === 0) continue;
    const deuda = deudas.get(h.persona) ?? { persona: h.persona, jornadas: [], porMoneda: [] };
    deuda.jornadas.push(h);
    const total = deuda.porMoneda.find((m) => m.moneda === h.moneda);
    if (total) total.monto += h.costo;
    else deuda.porMoneda.push({ monto: h.costo, moneda: h.moneda });
    deudas.set(h.persona, deuda);
  }
  return [...deudas.values()];
}

export interface TrabajoEtapa {
  jornadas: number;
  horas: number;
  costo: Total; // changas, en ARS
}

export function calcularTrabajoEtapa(datos: BaseDatos, etapaId: string): TrabajoEtapa {
  const delaEtapa = datos.horas_trabajo.filter((h) => h.etapa_id === etapaId);
  return {
    jornadas: delaEtapa.length,
    horas: delaEtapa.reduce((s, h) => s + h.horas, 0),
    costo: sumarARS(delaEtapa.filter(esChanga).map((h) => ({ monto: h.costo, moneda: h.moneda })), datos.tipos_cambio),
  };
}

// "≈ $ 70.000" para mostrar al lado de un monto en otra moneda; null si ya está en pesos o falta el tipo de cambio.
export function textoEnPesos(monto: number, moneda: Moneda, tipos: TipoCambio[]): string | null {
  if (moneda === 'ARS') return null;
  const ars = aARS(monto, moneda, tipos);
  return ars === null ? null : `≈ $ ${Math.round(ars).toLocaleString('es-AR')}`;
}
