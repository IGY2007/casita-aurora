// Inicio: accesos grandes para lo de todos los días (fichar, cargar compra, sacar fotos, tareas), lo próximo
// por hacer, y debajo el resumen de la hoja "Resumen" del Excel: gasto total, presupuesto, envíos y tipos de cambio.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Image, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarraProgreso } from '@/componentes/BarraProgreso';
import { BotonTactil, Tactil } from '@/componentes/BotonTactil';
import { Encabezado } from '@/componentes/Encabezado';
import { AvisoSubida, HileraFotos, useSubirFotos } from '@/componentes/fotos';
import type { NombreIcono } from '@/componentes/FilaRegistro';
import { useTour } from '@/componentes/Tour';
import { Tarjeta } from '@/componentes/Tarjeta';
import { calcularResumen, usdAARS, type Total } from '@/datos/calculos';
import { useDatos } from '@/datos/DatosProvider';
import { fraseDelDia } from '@/datos/frases';
import { proximaTarea } from '@/datos/tareas';
import { NOMBRES_CASA_DOLAR } from '@/datos/tipos';
import { fechaCorta, formatoMoneda, numeroATexto } from '@/datos/formato';
import { colores, espacio, radios, tam, texto } from '@/tema';

const logo = require('../../../assets/icon.png');

function montoARS(total: Total): string {
  return `${formatoMoneda(total.ars, 'ARS')}${total.incompleto ? ' *' : ''}`;
}

function Dato({ etiqueta, valor, detalle, color, retraso }: { etiqueta: string; valor: string; detalle?: string; color?: string; retraso: number }) {
  return (
    <Tarjeta retraso={retraso} estilo={{ flex: 1, minWidth: 150, gap: espacio(1) }}>
      <Text style={texto.etiqueta}>{etiqueta}</Text>
      <Text style={[texto.subtitulo, { fontSize: tam(19), color: color ?? colores.texto }]} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      {detalle && <Text style={[texto.secundario, { fontSize: tam(12) }]}>{detalle}</Text>}
    </Tarjeta>
  );
}

// Botón grande de acceso rápido (dos por fila).
function Acceso({ icono, titulo, detalle, destacado, onPress }: { icono: NombreIcono; titulo: string; detalle: string; destacado?: boolean; onPress: () => void }) {
  return (
    <Tactil onPress={onPress} estiloContenedor={{ flexBasis: '47%', flexGrow: 1 }}>
      <Tarjeta estilo={{ minHeight: 112, gap: espacio(2), backgroundColor: destacado ? colores.acento : colores.tarjeta }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: destacado ? 'rgba(255,255,255,0.25)' : colores.acentoSuave,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icono} size={24} color={destacado ? colores.sobreAcento : colores.acento} />
        </View>
        <Text style={[texto.subtitulo, destacado ? { color: colores.sobreAcento } : null]}>{titulo}</Text>
        <Text style={[texto.secundario, { fontSize: tam(13) }, destacado ? { color: colores.sobreAcento } : null]} numberOfLines={2}>
          {detalle}
        </Text>
      </Tarjeta>
    </Tactil>
  );
}

function Enlace({ icono, titulo, onPress }: { icono: NombreIcono; titulo: string; onPress: () => void }) {
  return (
    <Tactil onPress={onPress} estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) }}>
      <Ionicons name={icono} size={20} color={colores.textoSecundario} />
      <Text style={[texto.cuerpo, { flex: 1, fontSize: tam(15) }]}>{titulo}</Text>
      <Ionicons name="chevron-forward" size={18} color={colores.textoTenue} />
    </Tactil>
  );
}

export default function PantallaResumen() {
  const { datos, sinConexion, recargar, estado } = useDatos();
  const margenes = useSafeAreaInsets();
  const { empezar: verGuia } = useTour();
  const { elegir: sacarFotos, progreso, selector } = useSubirFotos(datos?.etapa_actual_id ?? null);
  if (!datos) return null;

  const enCurso = datos.fichajes.find((f) => f.fin === null);
  const proxima = proximaTarea(datos);
  const pendientes = datos.tareas.filter((t) => !t.hecha).length;

  const r = calcularResumen(datos);
  const presupuestoARS = usdAARS(r.presupuestoUSD, datos.tipos_cambio);
  const hayIncompletos = r.gastoTotal.incompleto || r.enviado.incompleto;

  return (
    <ScrollView
      style={{ backgroundColor: colores.fondo }}
      contentContainerStyle={{ padding: espacio(4), paddingTop: margenes.top + espacio(4), paddingBottom: espacio(10), gap: espacio(4) }}
    >
      <Encabezado
        titulo="Casita Aurora"
        subtitulo="Control de obra · Bariloche"
        izquierda={<Image source={logo} style={{ width: 48, height: 48, borderRadius: 24 }} />}
        derecha={
          <View style={{ flexDirection: 'row' }}>
            <Tactil onPress={() => router.push('/ajustes')} estilo={{ padding: espacio(2) }}>
              <Ionicons name="text" size={24} color={colores.texto} accessibilityLabel="Letra y colores" />
            </Tactil>
            <Tactil onPress={verGuia} estilo={{ padding: espacio(2) }}>
              <Ionicons name="help-circle-outline" size={26} color={colores.texto} accessibilityLabel="Ver la guía de la app" />
            </Tactil>
            <Tactil onPress={recargar} estilo={{ padding: espacio(2) }} deshabilitado={estado === 'cargando'}>
              <Ionicons name="refresh" size={24} color={colores.texto} accessibilityLabel="Actualizar" />
            </Tactil>
          </View>
        }
      />
      {selector}

      {sinConexion && (
        <View style={{ flexDirection: 'row', gap: espacio(2), alignItems: 'center', backgroundColor: colores.advertenciaSuave, borderRadius: radios.campo, padding: espacio(3) }}>
          <Ionicons name="cloud-offline-outline" size={20} color={colores.advertencia} />
          <Text style={{ flex: 1, fontSize: tam(14), color: colores.texto }}>Sin conexión: estás viendo la última copia guardada.</Text>
        </View>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio(3) }}>
        <Acceso
          icono={enCurso ? 'timer' : 'play-circle-outline'}
          titulo="Fichar jornada"
          detalle={enCurso ? `${enCurso.persona} está trabajando` : 'Empezar o terminar el día'}
          destacado={Boolean(enCurso)}
          onPress={() => router.navigate('/horas')}
        />
        <Acceso icono="receipt-outline" titulo="Cargar compra" detalle="Anotar lo que se compró" onPress={() => router.push('/gasto')} />
        <Acceso icono="camera-outline" titulo="Sacar fotos" detalle="Cómo va quedando la casa" onPress={sacarFotos} />
        <Acceso icono="checkbox-outline" titulo="Tareas" detalle={pendientes ? `${pendientes} por hacer` : 'Ver qué hay que hacer'} onPress={() => router.navigate('/tareas')} />
      </View>

      <AvisoSubida progreso={progreso} />

      {proxima && (
        <Tactil onPress={() => router.navigate('/tareas')}>
          <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), borderWidth: 2, borderColor: colores.acento }}>
            <Ionicons name="flag-outline" size={22} color={colores.acento} />
            <View style={{ flex: 1 }}>
              <Text style={texto.etiqueta}>Lo próximo</Text>
              <Text style={[texto.cuerpo, { fontWeight: '600' }]}>{proxima.texto}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colores.textoTenue} />
          </Tarjeta>
        </Tactil>
      )}

      <Tarjeta estilo={{ flexDirection: 'row', gap: espacio(3), backgroundColor: colores.acentoSuave }}>
        <Ionicons name="sparkles-outline" size={20} color={colores.acento} />
        <Text style={[texto.cuerpo, { flex: 1, fontSize: tam(15), lineHeight: tam(21), fontStyle: 'italic' }]}>{fraseDelDia()}</Text>
      </Tarjeta>

      {/* Tarjeta principal: gasto total y avance del presupuesto */}
      <View style={{ backgroundColor: colores.destacado, borderRadius: radios.tarjeta, padding: espacio(5), gap: espacio(3) }}>
        <Text style={[texto.etiqueta, { color: colores.sobreDestacadoSecundario }]}>Gasto total de obra</Text>
        <Text style={[texto.montoGrande, { color: colores.sobreDestacado, fontSize: tam(36) }]}>{montoARS(r.gastoTotal)}</Text>
        <Text style={{ color: colores.sobreDestacadoSecundario, fontSize: tam(13) }}>Materiales + changas</Text>
        <View style={{ height: 1, backgroundColor: colores.lineaDestacado, marginVertical: espacio(1) }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: colores.sobreDestacado, fontSize: tam(15) }}>Presupuesto</Text>
          <Text style={{ color: colores.sobreDestacado, fontSize: tam(15), fontWeight: '600' }}>{formatoMoneda(r.presupuestoUSD, 'USD')}</Text>
        </View>
        {r.fraccionEjecutada !== null ? (
          <>
            <BarraProgreso fraccion={r.fraccionEjecutada} />
            <Text style={{ color: colores.sobreDestacadoSecundario, fontSize: tam(13) }}>
              {numeroATexto(Math.round(r.fraccionEjecutada * 1000) / 10)}% ejecutado en materiales
              {presupuestoARS !== null && ` · presupuesto ≈ ${formatoMoneda(presupuestoARS, 'ARS')}`}
            </Text>
          </>
        ) : (
          <Tactil onPress={() => router.push('/tipos-cambio')} estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), backgroundColor: colores.lineaDestacado, borderRadius: radios.campo, padding: espacio(3) }}>
            <Ionicons name="swap-horizontal" size={18} color={colores.acento} />
            <Text style={{ flex: 1, color: colores.sobreDestacado, fontSize: tam(14) }}>Cargá el tipo de cambio del dólar para ver el avance del presupuesto</Text>
            <Ionicons name="chevron-forward" size={18} color={colores.sobreDestacadoSecundario} />
          </Tactil>
        )}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio(3) }}>
        <Dato etiqueta="Materiales" valor={montoARS(r.materiales)} detalle={`${datos.gastos.length} compras`} retraso={80} />
        <Dato
          etiqueta="Changas"
          valor={montoARS(r.changas)}
          detalle={
            r.changasPendientes.ars > 0
              ? `${formatoMoneda(r.changasPendientes.ars, 'ARS')} sin pagar · ${numeroATexto(r.horasPropias)} hs propias`
              : `${numeroATexto(r.horasChangas)} hs · ${numeroATexto(r.horasPropias)} hs propias`
          }
          retraso={140}
        />
        <Dato etiqueta="Enviado" valor={montoARS(r.enviado)} detalle={`${datos.transferencias.length} transferencias`} retraso={200} />
        <Dato
          etiqueta="Saldo de tus viejos"
          valor={formatoMoneda(r.saldo, 'ARS')}
          detalle={r.changasPendientes.ars > 0 ? 'Enviado − pagado (sin changas pendientes)' : 'Enviado − pagado'}
          color={r.saldo < 0 ? colores.peligro : colores.acento}
          retraso={260}
        />
      </View>

      <Tarjeta retraso={280} estilo={{ gap: espacio(3) }}>
        <Tactil onPress={() => router.push('/fotos')} estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3) }}>
          <Ionicons name="images-outline" size={22} color={colores.acento} />
          <View style={{ flex: 1 }}>
            <Text style={texto.subtitulo}>Fotos de la obra</Text>
            <Text style={texto.secundario}>{datos.fotos.length ? `${datos.fotos.length} fotos del avance` : 'Sacá o subí fotos del avance'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colores.textoTenue} />
        </Tactil>
        {datos.fotos.length > 0 && <HileraFotos fotos={datos.fotos} />}
      </Tarjeta>

      <Tactil onPress={() => router.push('/resumen-obra')}>
        <Tarjeta retraso={300} estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3) }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colores.acentoSuave, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="stats-chart" size={20} color={colores.acento} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={texto.subtitulo}>Resumen de obra</Text>
            <Text style={texto.secundario}>Estadísticas de todo y exportar a PDF o Excel</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colores.textoTenue} />
        </Tarjeta>
      </Tactil>

      <Tarjeta retraso={340} estilo={{ gap: espacio(3) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={texto.subtitulo}>Tipos de cambio</Text>
          <Ionicons name="swap-horizontal" size={20} color={colores.textoSecundario} />
        </View>
        {datos.tipos_cambio.map((t) => (
          <View key={t.moneda} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={texto.cuerpo}>1 {t.moneda}</Text>
            <Text style={[texto.cuerpo, { color: t.ars_por_unidad ? colores.texto : colores.textoTenue }]}>
              {t.ars_por_unidad ? `${formatoMoneda(t.ars_por_unidad, 'ARS')}${t.actualizado ? ` · ${fechaCorta(t.actualizado)}` : ''}` : 'Sin cargar'}
            </Text>
          </View>
        ))}
        <Text style={[texto.secundario, { fontSize: tam(13) }]}>
          {datos.cotizacion.automatica ? `Se actualiza sola cada día · dólar ${NOMBRES_CASA_DOLAR[datos.cotizacion.dolar]}` : 'Cargados a mano'}
        </Text>
        <BotonTactil titulo="Cambiar" icono="create-outline" variante="secundario" onPress={() => router.push('/tipos-cambio')} />
      </Tarjeta>

      <Tarjeta retraso={380} estilo={{ paddingVertical: espacio(1) }}>
        <Enlace icono="help-circle-outline" titulo="Ver la guía de la app" onPress={verGuia} />
        <View style={{ height: 1, backgroundColor: colores.borde }} />
        <Enlace icono="text" titulo="Letra más grande y modo oscuro" onPress={() => router.push('/ajustes')} />
        <View style={{ height: 1, backgroundColor: colores.borde }} />
        <Enlace icono="person-add-outline" titulo="Invitar a otra persona" onPress={() => router.push('/invitar')} />
      </Tarjeta>

      {hayIncompletos && (
        <Text style={[texto.secundario, { fontSize: tam(12) }]}>* Hay montos en otra moneda sin tipo de cambio cargado; no se suman.</Text>
      )}
    </ScrollView>
  );
}
