// Fila de una tarea por hacer: casillero de hecha, número de paso, texto, prioridad y (opcional) la etapa;
// tocarla la edita. Con `mover` muestra flechitas para cambiar el orden en lugar de abrirla.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import type { Prioridad, Tarea } from '@/datos/tipos';
import { colores, espacio, radios, tam, texto } from '@/tema';

import { Tactil } from './BotonTactil';
import { Casilla } from './Casilla';

const COLOR_PRIORIDAD: Record<Prioridad, { fondo: string; texto: string }> = {
  Alta: { fondo: colores.peligroSuave, texto: colores.peligro },
  Media: { fondo: colores.advertenciaSuave, texto: colores.advertencia },
  Baja: { fondo: colores.fondo, texto: colores.textoSecundario },
};

export function ChipPrioridad({ prioridad }: { prioridad: Prioridad }) {
  const { fondo, texto: color } = COLOR_PRIORIDAD[prioridad];
  return (
    <View style={{ backgroundColor: fondo, borderRadius: radios.chip, paddingHorizontal: espacio(2), paddingVertical: 1 }}>
      <Text style={{ fontSize: tam(11), fontWeight: '700', color }}>{prioridad.toUpperCase()}</Text>
    </View>
  );
}

interface PropsFilaTarea {
  t: Tarea;
  etapa?: string;
  numero?: number; // paso en el orden de la obra
  onMarcar: () => void;
  mover?: { arriba?: () => void; abajo?: () => void };
}

function Flecha({ icono, onPress }: { icono: 'arrow-up' | 'arrow-down'; onPress?: () => void }) {
  return (
    <Tactil onPress={() => onPress?.()} deshabilitado={!onPress} estilo={{ padding: espacio(2), borderRadius: radios.campo, backgroundColor: colores.fondo }}>
      <Ionicons name={icono} size={20} color={colores.texto} />
    </Tactil>
  );
}

export function FilaTarea({ t, etapa, numero, onMarcar, mover }: PropsFilaTarea) {
  const contenido = (
    <>
      <Text style={[texto.cuerpo, t.hecha ? { color: colores.textoTenue, textDecorationLine: 'line-through' } : null]}>
        {numero !== undefined && !mover && <Text style={{ color: colores.textoSecundario, fontWeight: '600' }}>{numero}. </Text>}
        {t.texto}
      </Text>
      {(!t.hecha || etapa) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), flexWrap: 'wrap' }}>
          {!t.hecha && <ChipPrioridad prioridad={t.prioridad} />}
          {etapa && (
            <Text style={[texto.secundario, { fontSize: tam(12), flexShrink: 1 }]} numberOfLines={1}>
              {etapa}
            </Text>
          )}
        </View>
      )}
    </>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) }}>
      {mover ? (
        <>
          <View style={{ width: 28, alignItems: 'center' }}>
            <Text style={[texto.subtitulo, { color: colores.textoSecundario }]}>{numero}</Text>
          </View>
          <View style={{ flex: 1, gap: espacio(1) }}>{contenido}</View>
          <View style={{ flexDirection: 'row', gap: espacio(1) }}>
            <Flecha icono="arrow-up" onPress={mover.arriba} />
            <Flecha icono="arrow-down" onPress={mover.abajo} />
          </View>
        </>
      ) : (
        <>
          <Casilla marcada={t.hecha} onPress={onMarcar} etiqueta={`Hecha: ${t.texto}`} />
          <Tactil onPress={() => router.push({ pathname: '/tarea', params: { id: t.id } })} estiloContenedor={{ flex: 1 }} estilo={{ gap: espacio(1) }}>
            {contenido}
          </Tactil>
        </>
      )}
    </View>
  );
}
