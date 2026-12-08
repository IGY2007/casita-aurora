// Tareas: todos los pasos hasta terminar la casa, con etapa y prioridad. Arriba "lo próximo" (la primera
// pendiente en el orden de la obra); la lista se ve paso a paso (por etapa, numerada y reordenable con
// "Ordenar") o agrupada por prioridad.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAviso } from '@/componentes/Aviso';
import { BarraProgreso } from '@/componentes/BarraProgreso';
import { BotonFlotante } from '@/componentes/BotonFlotante';
import { Tactil } from '@/componentes/BotonTactil';
import { Casilla } from '@/componentes/Casilla';
import { Encabezado } from '@/componentes/Encabezado';
import { ChipPrioridad, FilaTarea } from '@/componentes/FilaTarea';
import { Opciones } from '@/componentes/formulario';
import { Tarjeta } from '@/componentes/Tarjeta';
import { useDatos } from '@/datos/DatosProvider';
import { moverTarea, ordenarTareas } from '@/datos/tareas';
import { PRIORIDADES, type Tarea } from '@/datos/tipos';
import { colores, espacio, radios, tam, texto } from '@/tema';

const VISTAS = ['Paso a paso', 'Por prioridad'] as const;

function Grupo({ titulo, subtitulo, tareas, etapaDe, numeroDe, moverDe, onMarcar, retraso, destacado }: {
  titulo: string;
  subtitulo: string;
  tareas: Tarea[];
  etapaDe?: (t: Tarea) => string | undefined;
  numeroDe?: (t: Tarea) => number | undefined;
  moverDe?: (t: Tarea) => { arriba?: () => void; abajo?: () => void };
  onMarcar: (t: Tarea) => void;
  retraso: number;
  destacado?: boolean;
}) {
  return (
    <View style={{ gap: espacio(2) }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio(3), paddingHorizontal: espacio(1) }}>
        <Text style={[texto.etiqueta, { flex: 1 }, destacado ? { color: colores.acento } : null]}>{titulo}</Text>
        <Text style={texto.etiqueta}>{subtitulo}</Text>
      </View>
      <Tarjeta retraso={retraso} estilo={{ paddingVertical: espacio(1) }}>
        {tareas.map((t, j) => (
          <View key={t.id} style={j > 0 ? { borderTopWidth: 1, borderColor: colores.borde } : undefined}>
            <FilaTarea t={t} etapa={etapaDe?.(t)} numero={numeroDe?.(t)} mover={moverDe?.(t)} onMarcar={() => onMarcar(t)} />
          </View>
        ))}
      </Tarjeta>
    </View>
  );
}

export default function PantallaTareas() {
  const { datos, guardar } = useDatos();
  const avisar = useAviso();
  const margenes = useSafeAreaInsets();
  const [vista, setVista] = useState<(typeof VISTAS)[number] | null>('Paso a paso');
  const [verHechas, setVerHechas] = useState(false);
  const [ordenando, setOrdenando] = useState(false);
  if (!datos) return null;

  const numeroEtapa = new Map(datos.etapas.map((e, i) => [e.id, i + 1]));
  const nombreEtapa = (t: Tarea) => {
    const e = datos.etapas.find((x) => x.id === t.etapa_id);
    return e ? `Etapa ${numeroEtapa.get(e.id)} · ${e.nombre}` : undefined;
  };
  const pendientes = ordenarTareas(
    datos,
    datos.tareas.filter((t) => !t.hecha),
  );
  const hechas = datos.tareas.filter((t) => t.hecha);
  const proxima = pendientes[0];
  const total = datos.tareas.length;

  function marcar(t: Tarea) {
    const hecha = !t.hecha;
    guardar((d) => ({ ...d, tareas: d.tareas.map((x) => (x.id === t.id ? { ...x, hecha } : x)) }), `${hecha ? 'Hecha' : 'Por hacer'}: ${t.texto}`).catch((e: unknown) =>
      avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó'),
    );
  }

  // Número de paso de cada tarea pendiente, en el orden de la obra.
  const numeroPaso = new Map(pendientes.map((t, i) => [t.id, i + 1]));
  const pasoAPaso = vista !== 'Por prioridad';

  function mover(t: Tarea, direccion: -1 | 1) {
    guardar((d) => moverTarea(d, t.id, direccion), `Reordenar tareas: ${t.texto}`).catch((e: unknown) =>
      avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó el orden'),
    );
  }
  // Flechitas: solo se mueve dentro de su etapa (el orden entre etapas lo dan las etapas).
  function moverDe(t: Tarea) {
    const deEtapa = pendientes.filter((x) => x.etapa_id === t.etapa_id);
    const i = deEtapa.findIndex((x) => x.id === t.id);
    return { arriba: i > 0 ? () => mover(t, -1) : undefined, abajo: i < deEtapa.length - 1 ? () => mover(t, 1) : undefined };
  }

  // Grupos según la vista elegida (sin la próxima, que va destacada arriba, salvo al ordenar).
  const resto = ordenando ? pendientes : pendientes.slice(1);
  const grupos: { clave: string; titulo: string; tareas: Tarea[]; actual: boolean }[] =
    vista === 'Por prioridad'
      ? PRIORIDADES.map((p) => ({ clave: p, titulo: `Prioridad ${p.toLowerCase()}`, tareas: resto.filter((t) => t.prioridad === p), actual: false }))
      : [
          ...datos.etapas.map((e, i) => ({
            clave: e.id,
            titulo: `Etapa ${i + 1} · ${e.nombre}`,
            tareas: resto.filter((t) => t.etapa_id === e.id),
            actual: e.id === datos.etapa_actual_id,
          })),
          { clave: '_', titulo: 'Generales (sin etapa)', tareas: resto.filter((t) => !t.etapa_id || !numeroEtapa.has(t.etapa_id)), actual: false },
        ];

  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo }}>
      <ScrollView contentContainerStyle={{ padding: espacio(4), paddingTop: margenes.top + espacio(4), paddingBottom: 120, gap: espacio(4) }}>
        <Encabezado
          titulo="Tareas"
          subtitulo={total ? `${pendientes.length} por hacer · ${hechas.length} hechas` : 'Todos los pasos hasta terminar la casa'}
          derecha={
            pasoAPaso && pendientes.length > 1 ? (
              <Tactil
                onPress={() => setOrdenando((o) => !o)}
                estilo={{ paddingVertical: espacio(2), paddingHorizontal: espacio(3), borderRadius: radios.chip, backgroundColor: ordenando ? colores.texto : colores.tarjeta }}
              >
                <Text style={{ fontSize: tam(14), fontWeight: '600', color: ordenando ? colores.sobreTexto : colores.texto }}>{ordenando ? 'Listo' : 'Ordenar'}</Text>
              </Tactil>
            ) : undefined
          }
        />

        {total > 0 && (
          <View style={{ gap: espacio(2) }}>
            <BarraProgreso fraccion={hechas.length / total} alto={8} />
            <Text style={[texto.secundario, { fontSize: tam(13) }]}>{Math.round((hechas.length / total) * 100)}% de los pasos hechos</Text>
          </View>
        )}

        {proxima && !ordenando && (
          <View style={{ backgroundColor: colores.destacado, borderRadius: radios.tarjeta, padding: espacio(5), gap: espacio(3) }}>
            <Text style={[texto.etiqueta, { color: colores.sobreDestacadoSecundario }]}>Lo próximo</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3) }}>
              <Casilla marcada={false} onPress={() => marcar(proxima)} etiqueta={`Hecha: ${proxima.texto}`} />
              <Tactil onPress={() => router.push({ pathname: '/tarea', params: { id: proxima.id } })} estiloContenedor={{ flex: 1 }} estilo={{ gap: espacio(2) }}>
                <Text style={{ color: colores.sobreDestacado, fontSize: tam(18), fontWeight: '600' }}>{proxima.texto}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), flexWrap: 'wrap' }}>
                  <ChipPrioridad prioridad={proxima.prioridad} />
                  {nombreEtapa(proxima) && (
                    <Text style={{ color: colores.sobreDestacadoSecundario, fontSize: tam(13), flexShrink: 1 }} numberOfLines={1}>
                      {nombreEtapa(proxima)}
                    </Text>
                  )}
                </View>
              </Tactil>
            </View>
          </View>
        )}

        {total === 0 && (
          <Tarjeta estilo={{ alignItems: 'center', paddingVertical: espacio(10), gap: espacio(3) }}>
            <Ionicons name="checkbox-outline" size={44} color={colores.textoTenue} />
            <Text style={texto.secundario}>Todavía no hay tareas.</Text>
            <Text style={[texto.secundario, { fontSize: tam(13) }]}>Tocá el botón + para agregar.</Text>
          </Tarjeta>
        )}

        {resto.length > 0 && !ordenando && (
          <Opciones
            opciones={VISTAS}
            valor={vista}
            onCambio={(v) => {
              setVista(v);
              setOrdenando(false);
            }}
          />
        )}
        {ordenando && (
          <Text style={[texto.secundario, { paddingHorizontal: espacio(1) }]}>
            Con las flechitas ponés las tareas en el orden en que se hacen. El paso 1 es “Lo próximo”.
          </Text>
        )}

        {grupos
          .filter((g) => g.tareas.length > 0)
          .map((g, i) => (
            <Grupo
              key={g.clave}
              titulo={`${g.titulo}${g.actual ? ' · en curso' : ''}`}
              subtitulo={String(g.tareas.length)}
              tareas={g.tareas}
              etapaDe={vista === 'Por prioridad' ? nombreEtapa : undefined}
              numeroDe={pasoAPaso ? (t) => numeroPaso.get(t.id) : undefined}
              moverDe={ordenando ? moverDe : undefined}
              onMarcar={marcar}
              retraso={i * 50}
              destacado={g.actual}
            />
          ))}

        {hechas.length > 0 && !ordenando && (
          <Tactil onPress={() => setVerHechas((v) => !v)} estilo={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espacio(1.5), paddingVertical: espacio(2) }}>
            <Ionicons name={verHechas ? 'chevron-up' : 'chevron-down'} size={16} color={colores.textoSecundario} />
            <Text style={[texto.secundario, { fontWeight: '600' }]}>
              {verHechas ? 'Ocultar' : 'Ver'} hechas ({hechas.length})
            </Text>
          </Tactil>
        )}
        {verHechas && hechas.length > 0 && <Grupo titulo="Hechas" subtitulo={String(hechas.length)} tareas={hechas} etapaDe={nombreEtapa} onMarcar={marcar} retraso={0} />}
      </ScrollView>
      <BotonFlotante etiqueta="Agregar tarea" onPress={() => router.push('/tarea')} />
    </View>
  );
}
