// Detalle de una etapa (/etapa?id=...): totales y etapa actual arriba; abajo tres solapas para no tener que
// bajar tanto: Materiales (grupos plegables, con casillero de comprado, otros gastos y "ya disponible"),
// Tareas (checklist) y Fotos y trabajo.
// Lo comprado y vinculado a un gasto cuenta lo pagado realmente; lo pendiente, el precio estimado.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useAviso } from '@/componentes/Aviso';
import { BarraProgreso } from '@/componentes/BarraProgreso';
import { BotonFlotante } from '@/componentes/BotonFlotante';
import { BotonTactil, Tactil } from '@/componentes/BotonTactil';
import { Casilla } from '@/componentes/Casilla';
import { Dialogo } from '@/componentes/Dialogo';
import { FilaTarea } from '@/componentes/FilaTarea';
import { Opciones } from '@/componentes/formulario';
import { HileraFotos } from '@/componentes/fotos';
import { Tarjeta } from '@/componentes/Tarjeta';
import { aUSD, calcularLista, calcularTrabajoEtapa, totalMaterial, totalMaterialUSD, type ValorMaterial } from '@/datos/calculos';
import { useDatos } from '@/datos/DatosProvider';
import { fechaCorta, formatoMoneda, numeroATexto } from '@/datos/formato';
import { ordenarTareas } from '@/datos/tareas';
import type { Etapa, Gasto, MaterialLista, Moneda, Tarea, TipoCambio } from '@/datos/tipos';
import { colores, espacio, radios, tam, texto } from '@/tema';

function detalleCantidad(m: MaterialLista): string {
  const partes: string[] = [];
  if (m.cantidad !== null) partes.push(`${numeroATexto(m.cantidad)} ${m.unidad ?? ''}`.trim());
  if (m.precio_unitario !== null) partes.push(`${formatoMoneda(m.precio_unitario, m.moneda)} c/u`);
  return partes.join(' × ');
}

// "≈ US$ 81" si la moneda no es USD y hay tipo de cambio.
function enDolares(monto: number, moneda: Moneda, tipos: TipoCambio[]): string | null {
  if (moneda === 'USD') return null;
  const usd = aUSD(monto, moneda, tipos);
  return usd === null ? 'sin tipo de cambio' : `≈ ${formatoMoneda(usd, 'USD')}`;
}

interface PropsFila {
  v: ValorMaterial;
  tipos: TipoCambio[];
  onMarcar: () => void;
}

function FilaMaterial({ v, tipos, onMarcar }: PropsFila) {
  const { material: m, gasto } = v;
  const abrir = () => router.push({ pathname: '/material', params: { id: m.id } });

  // Comprado con gasto: manda lo pagado; si no, el estimado.
  const montoPrincipal = gasto ? formatoMoneda(gasto.monto, gasto.moneda) : m.precio_unitario === null ? '—' : formatoMoneda(totalMaterial(m), m.moneda);
  const equivalente = gasto ? enDolares(gasto.monto, gasto.moneda, tipos) : m.precio_unitario === null ? null : enDolares(totalMaterial(m), m.moneda, tipos);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) }}>
      {m.disponible ? (
        <View style={{ width: 28, alignItems: 'center' }}>
          <Ionicons name="checkmark-done" size={22} color={colores.textoTenue} />
        </View>
      ) : (
        <Casilla marcada={m.comprado} onPress={onMarcar} etiqueta={`Comprado: ${m.nombre}`} />
      )}
      <Tactil onPress={abrir} estiloContenedor={{ flex: 1 }} estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2) }}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[texto.cuerpo, m.comprado && !m.disponible ? { color: colores.textoSecundario } : null]} numberOfLines={2}>
            {m.nombre}
          </Text>
          {detalleCantidad(m) !== '' && (
            <Text style={[texto.secundario, { fontSize: tam(13) }, gasto ? { textDecorationLine: 'line-through', color: colores.textoTenue } : null]}>
              {detalleCantidad(m)}
            </Text>
          )}
          {m.observaciones && (
            <Text style={[texto.secundario, { fontSize: tam(12), color: colores.textoTenue }]} numberOfLines={2}>
              {m.observaciones}
            </Text>
          )}
          {gasto && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <Ionicons name="receipt" size={12} color={colores.acento} />
              <Text style={{ flexShrink: 1, fontSize: tam(12), color: colores.acento, fontWeight: '600' }}>
                Pagado el {fechaCorta(gasto.fecha)}
                {gasto.cantidad !== null ? ` · ${numeroATexto(gasto.cantidad)} ${gasto.unidad ?? ''}`.trimEnd() : ''}
              </Text>
            </View>
          )}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[texto.monto, m.disponible ? { color: colores.textoTenue, fontWeight: '400', fontSize: tam(14) } : null]}>
            {m.disponible && m.precio_unitario !== null ? `ref. ${montoPrincipal}` : montoPrincipal}
          </Text>
          {equivalente && <Text style={[texto.secundario, { fontSize: tam(12) }]}>{equivalente}</Text>}
          {gasto && v.estimadoUSD !== null && (
            <Text style={{ fontSize: tam(12), color: colores.textoTenue, textDecorationLine: 'line-through' }}>est. {formatoMoneda(v.estimadoUSD, 'USD')}</Text>
          )}
        </View>
      </Tactil>
    </View>
  );
}

function FilaOtroGasto({ g, tipos }: { g: Gasto; tipos: TipoCambio[] }) {
  const equivalente = enDolares(g.monto, g.moneda, tipos);
  return (
    <Tactil
      onPress={() => router.push({ pathname: '/gasto', params: { id: g.id } })}
      estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) }}
    >
      <View style={{ width: 28, alignItems: 'center' }}>
        <Ionicons name="receipt-outline" size={20} color={colores.acento} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={texto.cuerpo} numberOfLines={2}>
          {g.material}
        </Text>
        <Text style={[texto.secundario, { fontSize: tam(13) }]}>
          {fechaCorta(g.fecha)}
          {g.cantidad !== null ? ` · ${numeroATexto(g.cantidad)} ${g.unidad ?? ''}`.trimEnd() : ''}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={texto.monto}>{formatoMoneda(g.monto, g.moneda)}</Text>
        {equivalente && <Text style={[texto.secundario, { fontSize: tam(12) }]}>{equivalente}</Text>}
      </View>
    </Tactil>
  );
}

// Grupo de materiales en una tarjeta que se pliega tocando el título (muestra cuántos están comprados).
function Grupo({
  titulo,
  subtitulo,
  valores,
  retraso,
  tipos,
  onMarcar,
  inicialAbierto,
}: {
  titulo: string | null;
  subtitulo?: string;
  valores: ValorMaterial[];
  retraso: number;
  tipos: TipoCambio[];
  onMarcar: (m: MaterialLista) => void;
  inicialAbierto: boolean;
}) {
  const [abierto, setAbierto] = useState(inicialAbierto || !titulo);
  const aComprar = valores.filter((v) => !v.material.disponible);
  const comprados = aComprar.filter((v) => v.material.comprado).length;
  const completo = aComprar.length > 0 && comprados === aComprar.length;
  return (
    <Tarjeta retraso={retraso} estilo={{ paddingVertical: espacio(1) }}>
      {titulo && (
        <Tactil onPress={() => setAbierto((a) => !a)} estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) }}>
          <View style={{ width: 28, alignItems: 'center' }}>
            <Ionicons
              name={completo ? 'checkmark-circle' : abierto ? 'chevron-down' : 'chevron-forward'}
              size={22}
              color={completo ? colores.acento : colores.textoSecundario}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[texto.cuerpo, { fontWeight: '600' }]} numberOfLines={2}>
              {titulo}
            </Text>
            <Text style={[texto.secundario, { fontSize: tam(13) }]}>
              {aComprar.length > 0 ? `${comprados} de ${aComprar.length} comprados` : `${valores.length} ${valores.length === 1 ? 'material' : 'materiales'}`}
            </Text>
          </View>
          {subtitulo && <Text style={texto.monto}>{subtitulo}</Text>}
        </Tactil>
      )}
      {abierto &&
        valores.map((v, j) => (
          <View key={v.material.id} style={j > 0 || titulo ? { borderTopWidth: 1, borderColor: colores.borde } : undefined}>
            <FilaMaterial v={v} tipos={tipos} onMarcar={() => onMarcar(v.material)} />
          </View>
        ))}
    </Tarjeta>
  );
}

// Compras de la etapa que no son de la lista de materiales, plegadas como un grupo más (empieza cerrado).
function GrupoOtrosGastos({ gastos, totalUSD, retraso, tipos }: { gastos: Gasto[]; totalUSD: number; retraso: number; tipos: TipoCambio[] }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <Tarjeta retraso={retraso} estilo={{ paddingVertical: espacio(1) }}>
      <Tactil onPress={() => setAbierto((a) => !a)} estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) }}>
        <View style={{ width: 28, alignItems: 'center' }}>
          <Ionicons name={abierto ? 'chevron-down' : 'chevron-forward'} size={22} color={colores.textoSecundario} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[texto.cuerpo, { fontWeight: '600' }]} numberOfLines={2}>
            Compras fuera de la lista
          </Text>
          <Text style={[texto.secundario, { fontSize: tam(13) }]}>{gastos.length === 1 ? '1 compra' : `${gastos.length} compras`}</Text>
        </View>
        <Text style={texto.monto}>{formatoMoneda(totalUSD, 'USD')}</Text>
      </Tactil>
      {abierto && (
        <>
          {gastos.map((g) => (
            <View key={g.id} style={{ borderTopWidth: 1, borderColor: colores.borde }}>
              <FilaOtroGasto g={g} tipos={tipos} />
            </View>
          ))}
          <Text style={[texto.secundario, { fontSize: tam(13), paddingVertical: espacio(3), borderTopWidth: 1, borderColor: colores.borde }]}>
            Gastos de esta etapa que no son de la lista de materiales. Suman al total; tocá uno para vincularlo con un material.
          </Text>
        </>
      )}
    </Tarjeta>
  );
}

const SOLAPAS = ['Materiales', 'Tareas', 'Fotos y trabajo'] as const;
const FILTROS = ['Todos', 'Faltan comprar'] as const;
type Solapa = (typeof SOLAPAS)[number];

// Solapas tipo iOS: una barra con las tres secciones de la etapa.
function Solapas({ valor, onCambio, contadores }: { valor: Solapa; onCambio: (s: Solapa) => void; contadores: Record<Solapa, string> }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colores.borde, borderRadius: radios.campo, padding: 3, gap: 3 }}>
      {SOLAPAS.map((s) => {
        const elegida = s === valor;
        return (
          <Tactil
            key={s}
            onPress={() => onCambio(s)}
            estiloContenedor={{ flex: 1 }}
            estilo={{
              alignItems: 'center',
              paddingVertical: espacio(2),
              borderRadius: radios.campo - 3,
              backgroundColor: elegida ? colores.tarjeta : 'transparent',
            }}
          >
            <Text
              style={{ fontSize: tam(14), fontWeight: elegida ? '700' : '500', color: elegida ? colores.texto : colores.textoSecundario }}
              numberOfLines={1}
            >
              {s}
            </Text>
            {contadores[s] !== '' && <Text style={{ fontSize: tam(12), color: colores.textoSecundario }}>{contadores[s]}</Text>}
          </Tactil>
        );
      })}
    </View>
  );
}

export default function PantallaEtapa() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { datos, guardar } = useDatos();
  const avisar = useAviso();
  const [preguntando, setPreguntando] = useState<MaterialLista | null>(null);
  // Siguiente etapa a proponer cuando se terminan todas las tareas de la etapa actual.
  const [proponerSiguiente, setProponerSiguiente] = useState<Etapa | null>(null);
  const [solapa, setSolapa] = useState<Solapa>('Materiales');
  const [soloFaltan, setSoloFaltan] = useState(false);

  const resumen = datos ? calcularLista(datos).etapas.find((e) => e.etapa.id === id) : undefined;
  if (!datos || !resumen) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: espacio(6) }}>
        <Text style={texto.secundario}>Esta etapa ya no existe.</Text>
      </View>
    );
  }
  const etapa = resumen.etapa;
  const tipos = datos.tipos_cambio;
  // Los "ya disponible" no suman: se muestran aparte con su precio de referencia.
  const disponibles: ValorMaterial[] = datos.materiales
    .filter((m) => m.etapa_id === etapa.id && m.disponible)
    .map((m) => ({ material: m, gasto: undefined, estimadoUSD: totalMaterialUSD(m, tipos), realUSD: null, valorUSD: null }));
  const vacia = resumen.materiales.length === 0 && disponibles.length === 0 && resumen.otrosGastos.length === 0;

  // Pendientes primero (por prioridad), las hechas al final.
  const tareas = ordenarTareas(
    datos,
    datos.tareas.filter((t) => t.etapa_id === etapa.id),
  ).sort((a, b) => Number(a.hecha) - Number(b.hecha));
  const tareasHechas = tareas.filter((t) => t.hecha).length;
  const trabajo = calcularTrabajoEtapa(datos, etapa.id);
  const fotos = datos.fotos.filter((f) => f.etapa_id === etapa.id);
  const esActual = datos.etapa_actual_id === etapa.id;
  const siguiente = datos.etapas[datos.etapas.findIndex((e) => e.id === etapa.id) + 1];

  function avisarError(e: unknown) {
    avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó');
  }

  function marcarActual(e: Etapa) {
    guardar((d) => ({ ...d, etapa_actual_id: e.id }), `Etapa actual: ${e.nombre}`)
      .then(() => avisar(`Ahora estás en: ${e.nombre}`))
      .catch(avisarError);
  }

  function marcarTarea(t: Tarea) {
    const hecha = !t.hecha;
    guardar((d) => ({ ...d, tareas: d.tareas.map((x) => (x.id === t.id ? { ...x, hecha } : x)) }), `${hecha ? 'Hecha' : 'Por hacer'}: ${t.texto}`).catch(
      avisarError,
    );
    // Con la última tarea de la etapa actual, se propone pasar a la siguiente.
    const quedanPendientes = tareas.some((x) => x.id !== t.id && !x.hecha);
    if (hecha && !quedanPendientes && esActual && siguiente) setProponerSiguiente(siguiente);
  }

  // Grupos en el orden en que aparecen (con "Faltan comprar", solo los pendientes).
  const grupos = new Map<string | null, ValorMaterial[]>();
  for (const v of resumen.materiales) {
    if (soloFaltan && v.material.comprado) continue;
    grupos.set(v.material.grupo, [...(grupos.get(v.material.grupo) ?? []), v]);
  }

  function marcar(m: MaterialLista) {
    const comprado = !m.comprado;
    const tieneGasto = m.gasto_id !== null && datos?.gastos.some((g) => g.id === m.gasto_id);
    guardar(
      (d) => ({
        ...d,
        // Al desmarcar se olvida el vínculo con el gasto (el gasto queda en Gastos y pasa a "otros gastos").
        materiales: d.materiales.map((x) =>
          x.id === m.id ? { ...x, comprado, gasto_id: comprado ? x.gasto_id : null, en_lista: comprado ? false : x.en_lista } : x,
        ),
      }),
      `${comprado ? 'Comprado' : 'Pendiente'}: ${m.nombre}`,
    ).catch((e: unknown) => avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó'));
    if (comprado && !tieneGasto) setPreguntando(m);
  }

  const fraccionComprada = resumen.subtotal === 0 ? 0 : resumen.compradoUSD / resumen.subtotal;
  const ahorro = resumen.diferenciaComprados;

  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo }}>
      <Stack.Screen
        options={{
          title: `Etapa ${resumen.numero}`,
          headerRight: () => (
            <Tactil
              onPress={() => router.push({ pathname: '/etapa-editar', params: { id: etapa.id } })}
              estilo={{ padding: espacio(2), marginRight: espacio(2) }}
            >
              <Ionicons name="create-outline" size={22} color={colores.texto} />
            </Tactil>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: espacio(4), paddingBottom: 120, gap: espacio(4) }}>
        <View style={{ backgroundColor: colores.destacado, borderRadius: radios.tarjeta, padding: espacio(5), gap: espacio(3) }}>
          <Text style={{ color: colores.sobreDestacado, fontSize: tam(22), fontWeight: '700' }}>{etapa.nombre}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <Text style={[texto.montoGrande, { color: colores.sobreDestacado }]}>{formatoMoneda(resumen.subtotal, 'USD')}</Text>
            <Text style={{ color: colores.sobreDestacadoSecundario, fontSize: tam(13) }}>
              {numeroATexto(Math.round(resumen.fraccionDelTotal * 1000) / 10)}% del total
            </Text>
          </View>
          <BarraProgreso fraccion={fraccionComprada} />
          <Text style={{ color: colores.sobreDestacadoSecundario, fontSize: tam(13) }}>
            {resumen.comprados} de {resumen.aComprar} comprados · gastado {formatoMoneda(resumen.compradoUSD, 'USD')} · pendiente{' '}
            {formatoMoneda(resumen.pendienteUSD, 'USD')}
          </Text>
          {Math.abs(resumen.subtotal - resumen.estimadoOriginal) >= 0.5 && (
            <Text style={{ color: colores.sobreDestacadoSecundario, fontSize: tam(13) }}>
              Estimado original de la lista: {formatoMoneda(resumen.estimadoOriginal, 'USD')}
            </Text>
          )}
          {Math.abs(ahorro) >= 0.5 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(1.5) }}>
              <Ionicons name={ahorro > 0 ? 'trending-down' : 'trending-up'} size={16} color={ahorro > 0 ? colores.acento : colores.peligro} />
              <Text style={{ color: ahorro > 0 ? colores.acento : colores.peligro, fontSize: tam(14), fontWeight: '600' }}>
                {ahorro > 0 ? 'Ahorraste' : 'Te pasaste'} {formatoMoneda(Math.abs(ahorro), 'USD')} en lo comprado
              </Text>
            </View>
          )}
          {resumen.incompleto && (
            <Text style={{ color: colores.advertencia, fontSize: tam(13) }}>* Hay montos en una moneda sin tipo de cambio cargado; no suman al total.</Text>
          )}
        </View>

        {esActual ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: espacio(2),
              backgroundColor: colores.acentoSuave,
              borderRadius: radios.campo,
              padding: espacio(3),
            }}
          >
            <Ionicons name="hammer" size={18} color={colores.acento} />
            <Text style={{ flex: 1, fontSize: tam(14), fontWeight: '600', color: colores.texto }}>Estás trabajando en esta etapa</Text>
          </View>
        ) : (
          <BotonTactil titulo="Marcar como etapa actual" icono="hammer-outline" variante="secundario" onPress={() => marcarActual(etapa)} />
        )}

        <Solapas
          valor={solapa}
          onCambio={setSolapa}
          contadores={{
            Materiales: resumen.aComprar > 0 ? `${resumen.comprados}/${resumen.aComprar} comprados` : '',
            Tareas: tareas.length > 0 ? `${tareasHechas}/${tareas.length} hechas` : '',
            'Fotos y trabajo': fotos.length > 0 ? `${fotos.length} fotos` : '',
          }}
        />

        {solapa === 'Materiales' && (
          <>
            {vacia && (
              <Tarjeta estilo={{ alignItems: 'center', paddingVertical: espacio(10), gap: espacio(3) }}>
                <Ionicons name="cube-outline" size={44} color={colores.textoTenue} />
                <Text style={texto.secundario}>Todavía no hay materiales en esta etapa.</Text>
                <Text style={[texto.secundario, { fontSize: tam(13) }]}>Tocá el botón + para agregar.</Text>
              </Tarjeta>
            )}

            {!vacia && resumen.materiales.some((v) => v.material.comprado) && (
              <Opciones opciones={FILTROS} valor={soloFaltan ? FILTROS[1] : FILTROS[0]} onCambio={(f) => setSoloFaltan(f === FILTROS[1])} />
            )}

            {[...grupos.entries()].map(([grupo, valores], i) => (
              <Grupo
                key={grupo ?? '_'}
                titulo={grupo}
                subtitulo={
                  grupo
                    ? formatoMoneda(
                        valores.reduce((s, v) => s + (v.valorUSD ?? 0), 0),
                        'USD',
                      )
                    : undefined
                }
                valores={valores}
                retraso={i * 40}
                tipos={tipos}
                onMarcar={marcar}
                inicialAbierto={grupos.size <= 2}
              />
            ))}
            {soloFaltan && grupos.size === 0 && !vacia && <Text style={[texto.secundario, { textAlign: 'center' }]}>Ya está todo comprado 🎉</Text>}

            {resumen.otrosGastos.length > 0 && (
              <GrupoOtrosGastos gastos={resumen.otrosGastos} totalUSD={resumen.otrosGastosUSD} retraso={grupos.size * 40} tipos={tipos} />
            )}

            {disponibles.length > 0 && (
              <Grupo titulo="Ya disponible (no suma)" valores={disponibles} retraso={0} tipos={tipos} onMarcar={marcar} inicialAbierto={false} />
            )}
          </>
        )}

        {solapa === 'Tareas' && (
          <View style={{ gap: espacio(2) }}>
            <Tarjeta estilo={{ paddingVertical: espacio(1) }}>
              {tareas.map((t, j) => (
                <View key={t.id} style={j > 0 ? { borderTopWidth: 1, borderColor: colores.borde } : undefined}>
                  <FilaTarea t={t} onMarcar={() => marcarTarea(t)} />
                </View>
              ))}
              <Tactil
                onPress={() => router.push({ pathname: '/tarea', params: { etapa: etapa.id } })}
                estilo={[
                  { flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) },
                  tareas.length > 0 ? { borderTopWidth: 1, borderColor: colores.borde } : null,
                ]}
              >
                <View style={{ width: 28, alignItems: 'center' }}>
                  <Ionicons name="add-circle-outline" size={24} color={colores.acento} />
                </View>
                <Text style={{ fontSize: tam(15), fontWeight: '600', color: colores.acento }}>Agregar tarea</Text>
              </Tactil>
            </Tarjeta>
            {tareas.length > 0 && tareasHechas === tareas.length && (
              <Text style={[texto.secundario, { fontSize: tam(13), paddingHorizontal: espacio(1), color: colores.acento }]}>¡Todas las tareas hechas! 🎉</Text>
            )}
          </View>
        )}

        {solapa === 'Fotos y trabajo' && (
          <>
            <Tarjeta estilo={{ gap: espacio(3) }}>
              {fotos.length > 0 && <HileraFotos fotos={fotos} etapaId={etapa.id} />}
              <Tactil
                onPress={() => router.push({ pathname: '/fotos', params: { etapa: etapa.id } })}
                estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3) }}
              >
                <View style={{ width: 28, alignItems: 'center' }}>
                  <Ionicons name={fotos.length > 0 ? 'images-outline' : 'camera-outline'} size={22} color={colores.acento} />
                </View>
                <Text style={{ fontSize: tam(15), fontWeight: '600', color: colores.acento }}>
                  {fotos.length > 0 ? 'Ver y agregar fotos' : 'Agregar fotos de esta etapa'}
                </Text>
              </Tactil>
            </Tarjeta>
            {trabajo.jornadas > 0 && (
              <Tactil onPress={() => router.push('/horas')}>
                <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3) }}>
                  <Ionicons name="time-outline" size={22} color={colores.acento} />
                  <View style={{ flex: 1 }}>
                    <Text style={[texto.cuerpo, { fontWeight: '600' }]}>Trabajo en esta etapa</Text>
                    <Text style={[texto.secundario, { fontSize: tam(13) }]}>
                      {trabajo.jornadas} {trabajo.jornadas === 1 ? 'jornada' : 'jornadas'} · {numeroATexto(trabajo.horas)} hs
                    </Text>
                  </View>
                  <Text style={texto.monto}>
                    {formatoMoneda(trabajo.costo.ars, 'ARS')}
                    {trabajo.costo.incompleto ? ' *' : ''}
                  </Text>
                </Tarjeta>
              </Tactil>
            )}
            {etapa.notas && (
              <Tarjeta estilo={{ flexDirection: 'row', gap: espacio(3), backgroundColor: colores.acentoSuave }}>
                <Ionicons name="bulb-outline" size={20} color={colores.acento} />
                <Text style={[texto.cuerpo, { flex: 1, fontSize: tam(14), lineHeight: tam(20) }]}>{etapa.notas}</Text>
              </Tarjeta>
            )}
          </>
        )}
      </ScrollView>
      {solapa === 'Materiales' && <BotonFlotante etiqueta="Agregar material" onPress={() => router.push({ pathname: '/material', params: { etapa: etapa.id } })} />}
      {solapa === 'Tareas' && <BotonFlotante etiqueta="Agregar tarea" onPress={() => router.push({ pathname: '/tarea', params: { etapa: etapa.id } })} />}

      <Dialogo
        visible={preguntando !== null}
        titulo="¿Querés añadirlo a la página de gastos?"
        mensaje={preguntando ? `${preguntando.nombre} quedó marcado como comprado.` : undefined}
        onCerrar={() => setPreguntando(null)}
        opciones={[
          {
            texto: 'Sí, añadir a gastos',
            variante: 'primario',
            onPress: () => {
              const material = preguntando;
              setPreguntando(null);
              if (material) router.push({ pathname: '/gasto', params: { material: material.id } });
            },
          },
          { texto: 'No, solo marcarlo', variante: 'secundario', onPress: () => setPreguntando(null) },
        ]}
      />

      <Dialogo
        visible={proponerSiguiente !== null}
        titulo="¡Terminaste todas las tareas! 🎉"
        mensaje={proponerSiguiente ? `¿Pasás a la siguiente etapa: ${proponerSiguiente.nombre}?` : undefined}
        onCerrar={() => setProponerSiguiente(null)}
        opciones={[
          {
            texto: 'Sí, pasar a la siguiente',
            variante: 'primario',
            onPress: () => {
              const e = proponerSiguiente;
              setProponerSiguiente(null);
              if (e) marcarActual(e);
            },
          },
          { texto: 'Todavía no', variante: 'secundario', onPress: () => setProponerSiguiente(null) },
        ]}
      />
    </View>
  );
}
