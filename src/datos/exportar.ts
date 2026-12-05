// Exportar el resumen de obra: informe HTML (se imprime o guarda como PDF), planilla CSV con todos
// los movimientos, y las funciones del navegador para compartir/descargar e imprimir.
import { colores } from '@/tema';

import { aARS, esChanga } from './calculos';
import { fechaCorta, formatoMoneda, mesYAnio, numeroATexto } from './formato';
import type { ResumenObra } from './resumenObra';
import type { BaseDatos } from './tipos';

const escapar = (t: string | number | null | undefined) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const ars = (n: number) => formatoMoneda(n, 'ARS');
const usd = (n: number | null) => (n === null ? '—' : formatoMoneda(n, 'USD'));
const fechaLarga = (iso: string) => `${fechaCorta(iso)} ${iso.slice(0, 4)}`;

function tabla(columnas: string[], filas: (string | number)[][], numericas: number[] = []): string {
  if (filas.length === 0) return '<p class="vacio">Sin registros.</p>';
  const celda = (v: string | number, i: number, tag: 'td' | 'th') => `<${tag}${numericas.includes(i) ? ' class="num"' : ''}>${escapar(v)}</${tag}>`;
  return `<div class="tabla"><table><thead><tr>${columnas.map((c, i) => celda(c, i, 'th')).join('')}</tr></thead><tbody>${filas
    .map((f) => `<tr>${f.map((v, i) => celda(v, i, 'td')).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

// Estilos del informe, acotados a #informe-obra para no tocar la app al imprimir desde ella.
export const CSS_INFORME = `
#informe-obra { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: ${colores.texto}; background: ${colores.tarjeta}; max-width: 860px; margin: 0 auto; padding: 24px; font-size: 13px; line-height: 1.45; }
#informe-obra, #informe-obra * { box-sizing: border-box; }
#informe-obra .tabla { overflow-x: auto; -webkit-overflow-scrolling: touch; }
#informe-obra .mes { display: flex; align-items: center; gap: 8px; margin: 4px 0; }
#informe-obra .mes span { width: 110px; flex-shrink: 0; }
#informe-obra .carril { flex: 1; display: flex; gap: 2px; }
@media (max-width: 600px) { #informe-obra { padding: 16px; font-size: 12px; } #informe-obra th, #informe-obra td { padding: 5px 6px; } }
#informe-obra h1 { font-size: 28px; margin: 0; letter-spacing: -0.5px; }
#informe-obra h2 { font-size: 17px; margin: 28px 0 10px; padding-bottom: 6px; border-bottom: 2px solid ${colores.acento}; break-after: avoid; }
#informe-obra .sub { color: ${colores.textoSecundario}; margin: 4px 0 0; }
#informe-obra .frase { font-style: italic; color: ${colores.acento}; margin: 12px 0 0; }
#informe-obra .datos { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; }
#informe-obra .dato { background: ${colores.fondo}; border-radius: 12px; padding: 12px; break-inside: avoid; }
#informe-obra .dato b { display: block; font-size: 17px; margin-top: 2px; }
#informe-obra .dato span { font-size: 11px; text-transform: uppercase; letter-spacing: .6px; color: ${colores.textoSecundario}; font-weight: 600; }
#informe-obra .dato small { color: ${colores.textoSecundario}; }
#informe-obra table { width: 100%; min-width: 480px; border-collapse: collapse; margin: 6px 0; }
#informe-obra th, #informe-obra td { text-align: left; padding: 6px 8px; border-bottom: 1px solid ${colores.borde}; vertical-align: top; }
#informe-obra th { font-size: 11px; text-transform: uppercase; letter-spacing: .5px; color: ${colores.textoSecundario}; }
#informe-obra tr { break-inside: avoid; }
#informe-obra .num { text-align: right; white-space: nowrap; }
#informe-obra .barra { height: 10px; background: ${colores.acento}; border-radius: 5px; min-width: 2px; }
#informe-obra .barra.obra { background: ${colores.texto}; }
#informe-obra .vacio { color: ${colores.textoTenue}; }
#informe-obra h3 { font-size: 14px; margin: 18px 0 4px; }
.informe-imprimir { position: fixed; right: 16px; bottom: 16px; background: ${colores.texto}; color: ${colores.tarjeta}; border: 0; border-radius: 12px; padding: 12px 18px; font-size: 15px; font-weight: 600; }
@media print { #informe-obra { padding: 0; max-width: none; } .informe-imprimir { display: none; } }
`;

export function cuerpoInforme(datos: BaseDatos, r: ResumenObra, frase: string): string {
  const tipos = datos.tipos_cambio;
  const s = r.resumen;
  const nombreEtapa = new Map(datos.etapas.map((e, i) => [e.id, `${i + 1}. ${e.nombre}`]));
  const maxMes = Math.max(1, ...r.meses.map((m) => m.materiales + m.manoDeObra));
  const dato = (etiqueta: string, valor: string, detalle = '') => `<div class="dato"><span>${escapar(etiqueta)}</span><b>${escapar(valor)}</b><small>${escapar(detalle)}</small></div>`;

  const secciones = [
    `<h1>Casita Aurora</h1>
     <p class="sub">Resumen de obra · Bariloche · generado el ${escapar(fechaLarga(r.generado.slice(0, 10)))}</p>
     ${r.inicio && r.fin ? `<p class="sub">Del ${escapar(fechaLarga(r.inicio))} al ${escapar(fechaLarga(r.fin))} · ${r.diasCalendario} días de obra · ${r.diasTrabajados} días trabajados</p>` : ''}
     <p class="frase">“${escapar(frase)}”</p>`,

    `<h2>Números generales</h2>
     <div class="datos">
       ${dato('Gasto total', ars(s.gastoTotal.ars), 'materiales + mano de obra')}
       ${dato('Materiales', ars(s.materiales.ars), `${datos.gastos.length} compras`)}
       ${dato('Mano de obra', ars(s.changas.ars), `${numeroATexto(s.horasChangas)} hs pagas`)}
       ${dato('Presupuesto', usd(s.presupuestoUSD), `incluye ${numeroATexto(datos.imprevistos_porcentaje)}% de imprevistos`)}
       ${dato('Estimado original', usd(r.lista.estimadoOriginal), 'precios de la lista')}
       ${dato('Dinero enviado', ars(s.enviado.ars), `${datos.transferencias.length} transferencias`)}
       ${dato('Saldo', ars(s.saldo), s.changasPendientes.ars > 0 ? `enviado − pagado · ${ars(s.changasPendientes.ars)} de changas sin pagar` : 'enviado − pagado')}
       ${dato('Horas totales', `${numeroATexto(Math.round(r.horasTotales * 10) / 10)} hs`, `${numeroATexto(s.horasPropias)} hs propias`)}
       ${dato('Promedio por jornada', `${numeroATexto(Math.round(r.promedioHorasJornada * 10) / 10)} hs`, r.costoPromedioJornadaARS !== null ? `${ars(r.costoPromedioJornadaARS)} por changa` : '')}
       ${dato('Materiales comprados', `${r.materialesComprados} de ${r.materialesTotal}`, 'de la lista')}
       ${dato('Tareas hechas', `${r.tareasHechas} de ${r.tareasTotal}`, 'en todas las etapas')}
     </div>`,

    `<h2>Etapas</h2>
     ${tabla(
       ['Etapa', 'Estimado', 'Proyectado', 'Gastado', 'Materiales', 'Tareas', 'Trabajo'],
       r.etapas.map((e) => [
         `${e.numero}. ${e.nombre}${e.actual ? ' (en curso)' : ''}`,
         usd(e.estimadoUSD),
         usd(e.proyectadoUSD),
         usd(e.gastadoRealUSD),
         `${e.comprados}/${e.aComprar}`,
         e.tareas ? `${e.tareasHechas}/${e.tareas}` : '—',
         e.trabajo.jornadas ? `${numeroATexto(e.trabajo.horas)} hs · ${ars(e.trabajo.costo.ars)}` : '—',
       ]),
       [1, 2, 3, 4, 5, 6],
     )}
     <p class="sub">Subtotal ${usd(r.lista.subtotalGeneral)} + imprevistos ${usd(r.lista.imprevistos)} = total ${usd(r.lista.totalGeneral)}</p>`,

    `<h2>Trabajo por persona</h2>
     ${tabla(
       ['Persona', 'Jornadas', 'Días', 'Horas', 'Costo', 'Por pagar'],
       r.personas.map((p) => [p.persona, p.jornadas, p.dias, numeroATexto(p.horas), ars(p.costo.ars), p.porPagar ?? '—']),
       [1, 2, 3, 4, 5],
     )}`,

    `<h2>Gasto por mes</h2>
     ${tabla(
       ['Mes', 'Materiales', 'Mano de obra', 'Total'],
       r.meses.map((m) => [mesYAnio(`${m.mes}-01`), ars(m.materiales), ars(m.manoDeObra), ars(m.materiales + m.manoDeObra)]),
       [1, 2, 3],
     )}
     ${r.meses
       .map(
         (m) =>
           `<div class="mes"><span>${escapar(mesYAnio(`${m.mes}-01`))}</span><div class="carril"><div class="barra" style="width:${(m.materiales / maxMes) * 100}%"></div><div class="barra obra" style="width:${(m.manoDeObra / maxMes) * 100}%"></div></div></div>`,
       )
       .join('')}
     <p class="sub">Verde: materiales · negro: mano de obra.</p>`,

    `<h2>Compras más grandes</h2>
     ${tabla(
       ['Fecha', 'Material', 'Etapa', 'Monto', 'En pesos'],
       r.topGastos.map(({ gasto: g, ars: enPesos }) => [fechaLarga(g.fecha), g.material, g.categoria, formatoMoneda(g.monto, g.moneda), enPesos === null ? '—' : ars(enPesos)]),
       [3, 4],
     )}
     ${r.proveedores.length ? `<h2>Proveedores</h2>${tabla(['Proveedor', 'Compras', 'Total'], r.proveedores.map((p) => [p.nombre, p.compras, ars(p.ars)]), [1, 2])}` : ''}`,

    `<h2>Todas las compras</h2>
     ${tabla(
       ['Fecha', 'Material', 'Etapa', 'Cantidad', 'Proveedor', 'Monto'],
       [...datos.gastos]
         .sort((a, b) => a.fecha.localeCompare(b.fecha))
         .map((g) => [fechaLarga(g.fecha), g.material, g.categoria, g.cantidad !== null ? `${numeroATexto(g.cantidad)} ${g.unidad ?? ''}` : '', g.proveedor ?? '', formatoMoneda(g.monto, g.moneda)]),
       [5],
     )}`,

    `<h2>Todas las jornadas</h2>
     ${tabla(
       ['Fecha', 'Persona', 'Etapa', 'Tarea', 'Horas', 'Costo', 'Pago'],
       [...datos.horas_trabajo]
         .sort((a, b) => a.fecha.localeCompare(b.fecha))
         .map((h) => [
           fechaLarga(h.fecha),
           h.persona,
           (h.etapa_id && nombreEtapa.get(h.etapa_id)) || '',
           h.tarea ?? '',
           `${numeroATexto(h.horas)}${h.modalidad === 'Por horas' ? '' : ` (${h.modalidad.toLowerCase()})`}`,
           esChanga(h) ? formatoMoneda(h.costo, h.moneda) : 'Propio',
           esChanga(h) ? (h.pagado ? 'Pagado' : 'Pendiente') : '',
         ]),
       [4, 5],
     )}`,

    `<h2>Transferencias</h2>
     ${tabla(
       ['Fecha', 'Para', 'Enviado', 'Recibido', 'Método', 'Para qué'],
       [...datos.transferencias]
         .sort((a, b) => a.fecha.localeCompare(b.fecha))
         .map((t) => [
           fechaLarga(t.fecha),
           t.destinatario,
           formatoMoneda(t.monto_enviado, t.moneda_enviada),
           t.monto_recibido !== null && t.moneda_recibida ? formatoMoneda(t.monto_recibido, t.moneda_recibida) : '—',
           t.metodo_envio ?? '',
           t.para_que ?? '',
         ]),
       [2, 3],
     )}`,

    `<h2>Lista de materiales</h2>
     ${datos.etapas
       .map((e, i) => {
         const delaEtapa = datos.materiales.filter((m) => m.etapa_id === e.id);
         const tareas = datos.tareas.filter((t) => t.etapa_id === e.id);
         return `<h3>${i + 1}. ${escapar(e.nombre)}</h3>
           ${tareas.length ? `<p class="sub">Tareas: ${tareas.map((t) => `${t.hecha ? '☑' : '☐'} ${escapar(t.texto)}`).join(' · ')}</p>` : ''}
           ${tabla(
             ['Material', 'Cantidad', 'Precio estimado', 'Estado'],
             delaEtapa.map((m) => [
               m.nombre,
               m.cantidad !== null ? `${numeroATexto(m.cantidad)} ${m.unidad ?? ''}` : '',
               m.precio_unitario !== null ? formatoMoneda((m.cantidad ?? 1) * m.precio_unitario, m.moneda) : '—',
               m.disponible ? 'Ya disponible' : m.comprado ? 'Comprado' : 'Pendiente',
             ]),
             [1, 2],
           )}`;
       })
       .join('')}`,

    `<h2>Tipos de cambio usados</h2>
     ${tabla(
       ['Moneda', 'Pesos por unidad', 'Actualizado'],
       tipos.map((t) => [t.moneda, t.ars_por_unidad !== null ? ars(t.ars_por_unidad) : 'Sin cargar', t.actualizado ? fechaLarga(t.actualizado) : '—']),
       [1],
     )}
     <p class="sub">Los totales en pesos y dólares convierten cada monto con estos valores.</p>`,
  ];
  return `<div id="informe-obra">${secciones.join('\n')}</div>`;
}

// Documento HTML completo, para compartir como archivo (abre en cualquier navegador).
export function documentoInforme(cuerpo: string): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Casita Aurora · Resumen de obra</title><style>body{margin:0;background:${colores.tarjeta}}${CSS_INFORME}</style></head><body>${cuerpo}<button class="informe-imprimir" onclick="window.print()">Imprimir / guardar PDF</button></body></html>`;
}

// Una fila por movimiento (compras, jornadas, transferencias), separada por ";" para que Excel la abra bien.
export function csvMovimientos(datos: BaseDatos): string {
  const tipos = datos.tipos_cambio;
  const nombreEtapa = new Map(datos.etapas.map((e) => [e.id, e.nombre]));
  const num = (n: number | null) => (n === null ? '' : String(Math.round(n * 100) / 100).replace('.', ','));
  const filas: (string | number | null)[][] = [['Tipo', 'Fecha', 'Concepto', 'Etapa / categoría', 'Persona', 'Horas', 'Monto', 'Moneda', 'Monto en ARS', 'Estado', 'Notas']];
  for (const g of datos.gastos) {
    filas.push(['Compra', g.fecha, g.material, g.categoria, '', '', num(g.monto), g.moneda, num(aARS(g.monto, g.moneda, tipos)), g.estado, g.notas]);
  }
  for (const h of datos.horas_trabajo) {
    filas.push([
      esChanga(h) ? 'Changa' : 'Trabajo propio',
      h.fecha,
      h.tarea ?? '',
      (h.etapa_id && nombreEtapa.get(h.etapa_id)) || '',
      h.persona,
      num(h.horas),
      num(h.costo),
      h.moneda,
      num(aARS(h.costo, h.moneda, tipos)),
      esChanga(h) ? (h.pagado ? 'Pagado' : 'Pendiente') : '',
      h.observaciones,
    ]);
  }
  for (const t of datos.transferencias) {
    filas.push(['Transferencia', t.fecha, t.para_que ?? '', '', t.destinatario, '', num(t.monto_enviado), t.moneda_enviada, num(aARS(t.monto_enviado, t.moneda_enviada, tipos)), t.metodo_envio, t.observaciones]);
  }
  const celda = (v: string | number | null) => {
    const t = String(v ?? '');
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const [cabecera, ...resto] = filas;
  resto.sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  // BOM para que Excel reconozca las tildes.
  return '﻿' + [cabecera ?? [], ...resto].map((f) => f.map(celda).join(';')).join('\r\n');
}

// Comparte el archivo con la hoja de compartir del iPhone (Guardar en Archivos, WhatsApp, Mail…);
// si el navegador no puede, lo descarga.
export async function compartirArchivo(nombre: string, contenido: string, tipo: string): Promise<void> {
  const archivo = new File([contenido], nombre, { type: tipo });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: nombre });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// Imprime el informe desde la app (en el iPhone: Imprimir → pellizcar la vista previa → Guardar PDF).
// Se agrega al documento solo mientras dura la impresión y se oculta la app.
export function imprimirInforme(cuerpo: string): void {
  const estilo = document.createElement('style');
  estilo.textContent = `${CSS_INFORME}
    #informe-obra-impresion { display: none; }
    @media print {
      html, body { height: auto !important; overflow: visible !important; background: ${colores.tarjeta} !important; }
      body > *:not(#informe-obra-impresion) { display: none !important; }
      #informe-obra-impresion { display: block; }
    }`;
  const contenedor = document.createElement('div');
  contenedor.id = 'informe-obra-impresion';
  contenedor.innerHTML = cuerpo;
  document.head.appendChild(estilo);
  document.body.appendChild(contenedor);
  const limpiar = () => {
    estilo.remove();
    contenedor.remove();
    window.removeEventListener('afterprint', limpiar);
  };
  window.addEventListener('afterprint', limpiar);
  window.print();
  // Por si el navegador no avisa al terminar.
  setTimeout(limpiar, 60000);
}
