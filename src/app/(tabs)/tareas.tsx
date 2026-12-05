// Tareas: todos los pasos hasta terminar la casa, con etapa y prioridad. Arriba "lo próximo" (la primera
// pendiente: etapa más temprana, prioridad más alta); la lista se ve agrupada por etapa o por prioridad.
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
import { ordenarTareas } from '@/datos/tareas';
import { PRIORIDADES, type Tarea } from '@/datos/tipos';
import { colores, espacio, radios, texto } from '@/tema';

const VISTAS = ['Por etapa', 'Por prioridad'] as const;

function Grupo({ titulo, subtitulo, tareas, etapaDe, onMarcar, retraso, destacado }: {
  titulo: string;
  subtitulo: string;
  tareas: Tarea[];
  etapaDe?: (t: Tarea) => string | undefined;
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
            <FilaTarea t={t} etapa={etapaDe?.(t)} onMarcar={() => onMarcar(t)} />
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
  const [vista, setVista] = useState<(typeof VISTAS)[number] | null>('Por etapa');
  const [verHechas, setVerHechas] = useState(false);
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

  // Grupos según la vista elegida (sin la próxima, que va destacada arriba).
  const resto = pendientes.slice(1);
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
        <Encabezado titulo="Tareas" subtitulo={total ? `${pendientes.length} por hacer · ${hechas.length} hechas` : 'Todos los pasos hasta terminar la casa'} />

        {total > 0 && (
          <View style={{ gap: espacio(2) }}>
            <BarraProgreso fraccion={hechas.length / total} alto={8} />
            <Text style={[texto.secundario, { fontSize: 13 }]}>{Math.round((hechas.length / total) * 100)}% de los pasos hechos</Text>
          </View>
        )}

        {proxima && (
          <View style={{ backgroundColor: colores.texto, borderRadius: radios.tarjeta, padding: espacio(5), gap: espacio(3) }}>
            <Text style={[texto.etiqueta, { color: '#A8A8A8' }]}>Lo próximo</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3) }}>
              <Casilla marcada={false} onPress={() => marcar(proxima)} etiqueta={`Hecha: ${proxima.texto}`} />
              <Tactil onPress={() => router.push({ pathname: '/tarea', params: { id: proxima.id } })} estiloContenedor={{ flex: 1 }} estilo={{ gap: espacio(2) }}>
                <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '600' }}>{proxima.texto}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), flexWrap: 'wrap' }}>
                  <ChipPrioridad prioridad={proxima.prioridad} />
                  {nombreEtapa(proxima) && (
                    <Text style={{ color: '#A8A8A8', fontSize: 13, flexShrink: 1 }} numberOfLines={1}>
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
            <Text style={[texto.secundario, { fontSize: 13 }]}>Tocá el botón + para agregar.</Text>
          </Tarjeta>
        )}

        {resto.length > 0 && <Opciones opciones={VISTAS} valor={vista} onCambio={setVista} />}

        {grupos
          .filter((g) => g.tareas.length > 0)
          .map((g, i) => (
            <Grupo
              key={g.clave}
              titulo={`${g.titulo}${g.actual ? ' · en curso' : ''}`}
              subtitulo={String(g.tareas.length)}
              tareas={g.tareas}
              etapaDe={vista === 'Por prioridad' ? nombreEtapa : undefined}
              onMarcar={marcar}
              retraso={i * 50}
              destacado={g.actual}
            />
          ))}

        {hechas.length > 0 && (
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
