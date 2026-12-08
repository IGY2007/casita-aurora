// Resumen de obra: estadísticas de todo (plata, etapas, trabajo, materiales) y exportación del informe
// completo como PDF (imprimir) o archivo HTML, y de todos los movimientos como planilla CSV.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useAviso } from '@/componentes/Aviso';
import { BarraProgreso } from '@/componentes/BarraProgreso';
import { BotonTactil } from '@/componentes/BotonTactil';
import { Tarjeta } from '@/componentes/Tarjeta';
import { useDatos } from '@/datos/DatosProvider';
import { compartirArchivo, csvMovimientos, cuerpoInforme, documentoInforme, imprimirInforme } from '@/datos/exportar';
import { fechaCorta, formatoMoneda, mesYAnio, numeroATexto } from '@/datos/formato';
import { fraseDelDia } from '@/datos/frases';
import { calcularResumenObra } from '@/datos/resumenObra';
import { colores, espacio, radios, tam, texto } from '@/tema';

function Dato({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 140, backgroundColor: colores.fondo, borderRadius: radios.campo, padding: espacio(3), gap: 2 }}>
      <Text style={[texto.etiqueta, { fontSize: tam(11) }]}>{etiqueta}</Text>
      <Text style={[texto.monto, { fontSize: tam(17) }]} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      {detalle && <Text style={[texto.secundario, { fontSize: tam(12) }]}>{detalle}</Text>}
    </View>
  );
}

function Seccion({ titulo, icono, children, retraso }: { titulo: string; icono: ComponentProps<typeof Ionicons>['name']; children: ReactNode; retraso: number }) {
  return (
    <Tarjeta retraso={retraso} estilo={{ gap: espacio(3) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2) }}>
        <Ionicons name={icono} size={20} color={colores.acento} />
        <Text style={texto.subtitulo}>{titulo}</Text>
      </View>
      {children}
    </Tarjeta>
  );
}

const fechaLarga = (iso: string) => `${fechaCorta(iso)} ${iso.slice(0, 4)}`;
const redondeo = (n: number) => numeroATexto(Math.round(n * 10) / 10);

export default function PantallaResumenObra() {
  const { datos: datosCargados } = useDatos();
  const avisar = useAviso();
  if (!datosCargados) return null;
  const datos = datosCargados;

  const r = calcularResumenObra(datos);
  const s = r.resumen;
  const frase = fraseDelDia();
  const hoy = r.generado.slice(0, 10);
  const maxMes = Math.max(1, ...r.meses.map((m) => m.materiales + m.manoDeObra));

  function compartir(tipo: 'html' | 'csv') {
    const contenido = tipo === 'html' ? documentoInforme(cuerpoInforme(datos, r, frase)) : csvMovimientos(datos);
    const nombre = tipo === 'html' ? `casita-aurora-resumen-${hoy}.html` : `casita-aurora-movimientos-${hoy}.csv`;
    compartirArchivo(nombre, contenido, tipo === 'html' ? 'text/html' : 'text/csv').catch(() => avisar('No se pudo exportar'));
  }

  return (
    <ScrollView style={{ backgroundColor: colores.fondo }} contentContainerStyle={{ padding: espacio(4), paddingBottom: espacio(10), gap: espacio(4) }}>
      <Stack.Screen options={{ title: 'Resumen de obra' }} />

      <View style={{ backgroundColor: colores.destacado, borderRadius: radios.tarjeta, padding: espacio(5), gap: espacio(2) }}>
        <Text style={[texto.etiqueta, { color: colores.sobreDestacadoSecundario }]}>Casita Aurora</Text>
        <Text style={[texto.montoGrande, { color: colores.sobreDestacado }]}>{formatoMoneda(s.gastoTotal.ars, 'ARS')}</Text>
        <Text style={{ color: colores.sobreDestacadoSecundario, fontSize: tam(13) }}>
          {r.inicio && r.fin
            ? `Del ${fechaLarga(r.inicio)} al ${fechaLarga(r.fin)} · ${r.diasCalendario} días de obra · ${r.diasTrabajados} días trabajados`
            : 'Todavía no hay registros.'}
        </Text>
        <Text style={{ color: colores.acento, fontSize: tam(14), fontStyle: 'italic', marginTop: espacio(1) }}>“{frase}”</Text>
      </View>

      <Seccion titulo="Exportar" icono="share-outline" retraso={40}>
        <Text style={texto.secundario}>Informe completo con números, etapas, trabajo, compras, transferencias y la lista de materiales.</Text>
        <BotonTactil titulo="Guardar como PDF" icono="document-text-outline" onPress={() => imprimirInforme(cuerpoInforme(datos, r, frase))} />
        <BotonTactil titulo="Compartir informe (archivo)" icono="share-outline" variante="secundario" onPress={() => compartir('html')} />
        <BotonTactil titulo="Planilla de movimientos (Excel)" icono="grid-outline" variante="secundario" onPress={() => compartir('csv')} />
        <Text style={[texto.secundario, { fontSize: tam(12) }]}>
          En el iPhone, “Guardar como PDF” abre Imprimir: tocá Compartir arriba y elegí Guardar en Archivos.
        </Text>
      </Seccion>

      <Seccion titulo="Números" icono="calculator-outline" retraso={80}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio(2) }}>
          <Dato etiqueta="Materiales" valor={formatoMoneda(s.materiales.ars, 'ARS')} detalle={`${datos.gastos.length} compras`} />
          <Dato etiqueta="Mano de obra" valor={formatoMoneda(s.changas.ars, 'ARS')} detalle={`${numeroATexto(s.horasChangas)} hs pagas`} />
          <Dato etiqueta="Presupuesto" valor={formatoMoneda(s.presupuestoUSD, 'USD')} detalle={`estimado ${formatoMoneda(r.lista.estimadoOriginal, 'USD')}`} />
          <Dato etiqueta="Enviado" valor={formatoMoneda(s.enviado.ars, 'ARS')} detalle={`saldo ${formatoMoneda(s.saldo, 'ARS')}`} />
          <Dato etiqueta="Horas" valor={`${redondeo(r.horasTotales)} hs`} detalle={`${redondeo(r.promedioHorasJornada)} hs por jornada`} />
          <Dato etiqueta="Materiales" valor={`${r.materialesComprados} de ${r.materialesTotal}`} detalle="comprados" />
          <Dato etiqueta="Tareas" valor={`${r.tareasHechas} de ${r.tareasTotal}`} detalle="hechas" />
          {r.costoPromedioJornadaARS !== null && <Dato etiqueta="Changa promedio" valor={formatoMoneda(r.costoPromedioJornadaARS, 'ARS')} detalle="por jornada" />}
        </View>
      </Seccion>

      <Seccion titulo="Etapas" icono="bar-chart-outline" retraso={120}>
        {r.etapas.map((e) => (
          <View key={e.numero} style={{ gap: espacio(1.5) }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio(3) }}>
              <Text style={[texto.cuerpo, { flex: 1, fontSize: tam(15), fontWeight: e.actual ? '700' : '400' }]} numberOfLines={2}>
                {e.numero}. {e.nombre}
                {e.actual ? ' · en curso' : ''}
              </Text>
              <Text style={[texto.monto, { fontSize: tam(15) }]}>{formatoMoneda(e.proyectadoUSD, 'USD')}</Text>
            </View>
            <BarraProgreso fraccion={e.aComprar === 0 ? 0 : e.comprados / e.aComprar} alto={6} />
            <Text style={[texto.secundario, { fontSize: tam(12) }]}>
              {e.comprados}/{e.aComprar} materiales
              {e.tareas > 0 ? ` · ${e.tareasHechas}/${e.tareas} tareas` : ''}
              {e.trabajo.jornadas > 0 ? ` · ${numeroATexto(e.trabajo.horas)} hs de trabajo` : ''}
            </Text>
          </View>
        ))}
      </Seccion>

      {r.personas.length > 0 && (
        <Seccion titulo="Trabajo por persona" icono="people-outline" retraso={160}>
          {r.personas.map((p) => (
            <View key={p.persona} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio(3) }}>
              <View style={{ flex: 1 }}>
                <Text style={[texto.cuerpo, { fontWeight: '600' }]}>{p.persona}</Text>
                <Text style={[texto.secundario, { fontSize: tam(13) }]}>
                  {p.dias} {p.dias === 1 ? 'día' : 'días'} · {numeroATexto(p.horas)} hs{p.porPagar ? ` · debe ${p.porPagar}` : ''}
                </Text>
              </View>
              <Text style={texto.monto}>{formatoMoneda(p.costo.ars, 'ARS')}</Text>
            </View>
          ))}
        </Seccion>
      )}

      {r.meses.length > 0 && (
        <Seccion titulo="Gasto por mes" icono="calendar-outline" retraso={200}>
          {r.meses.map((m) => (
            <View key={m.mes} style={{ gap: espacio(1) }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={[texto.secundario, { fontSize: tam(13) }]}>{mesYAnio(`${m.mes}-01`)}</Text>
                <Text style={[texto.monto, { fontSize: tam(14) }]}>{formatoMoneda(m.materiales + m.manoDeObra, 'ARS')}</Text>
              </View>
              <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colores.fondo }}>
                <View style={{ width: `${(m.materiales / maxMes) * 100}%`, backgroundColor: colores.acento }} />
                <View style={{ width: `${(m.manoDeObra / maxMes) * 100}%`, backgroundColor: colores.texto }} />
              </View>
            </View>
          ))}
          <Text style={[texto.secundario, { fontSize: tam(12) }]}>Verde: materiales · negro: mano de obra.</Text>
        </Seccion>
      )}

      {r.topGastos.length > 0 && (
        <Seccion titulo="Compras más grandes" icono="receipt-outline" retraso={240}>
          {r.topGastos.map(({ gasto: g }) => (
            <View key={g.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio(3) }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={texto.cuerpo} numberOfLines={1}>
                  {g.material}
                </Text>
                <Text style={[texto.secundario, { fontSize: tam(13) }]} numberOfLines={1}>
                  {fechaCorta(g.fecha)} · {g.categoria}
                </Text>
              </View>
              <Text style={texto.monto}>{formatoMoneda(g.monto, g.moneda)}</Text>
            </View>
          ))}
        </Seccion>
      )}
    </ScrollView>
  );
}
