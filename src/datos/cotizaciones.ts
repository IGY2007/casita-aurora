// Cotizaciones del día desde internet: el dólar en pesos de dolarapi.com (blue, oficial o MEP, precio de venta)
// y el euro y la corona noruega cruzados con open.er-api.com (cuántos EUR/NOK vale 1 USD).
import { hoyISO } from './formato';
import type { BaseDatos, CasaDolar, TipoCambio } from './tipos';

type MonedaCambio = TipoCambio['moneda'];

export async function obtenerCotizaciones(casa: CasaDolar): Promise<Record<MonedaCambio, number>> {
  const [respuestaDolar, respuestaCruces] = await Promise.all([
    fetch(`https://dolarapi.com/v1/dolares/${casa}`, { cache: 'no-store' }),
    fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' }),
  ]);
  if (!respuestaDolar.ok || !respuestaCruces.ok) throw new Error('No se pudo consultar la cotización.');
  const dolar = (await respuestaDolar.json()) as { venta?: number };
  const cruces = (await respuestaCruces.json()) as { rates?: Partial<Record<string, number>> };

  const usd = dolar.venta;
  const eurPorUsd = cruces.rates?.EUR;
  const nokPorUsd = cruces.rates?.NOK;
  if (!usd || !eurPorUsd || !nokPorUsd) throw new Error('La cotización llegó incompleta.');
  // 1 EUR = (1 / EUR por USD) dólares = esos dólares × pesos por dólar.
  const redondear = (n: number) => Math.round(n * 100) / 100;
  return { USD: redondear(usd), EUR: redondear(usd / eurPorUsd), NOK: redondear(usd / nokPorUsd) };
}

export function tiposCambioDesde(valores: Record<MonedaCambio, number>): TipoCambio[] {
  const hoy = hoyISO();
  return (['USD', 'EUR', 'NOK'] as const).map((moneda) => ({ moneda, ars_por_unidad: valores[moneda], actualizado: hoy }));
}

// true si toca actualizar: cotización automática activada y algún valor no es de hoy.
export function cotizacionVencida(d: BaseDatos): boolean {
  const hoy = hoyISO();
  return d.cotizacion.automatica && (d.tipos_cambio.length < 3 || d.tipos_cambio.some((t) => t.actualizado !== hoy));
}
