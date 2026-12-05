// Fila de una tarea por hacer: casillero de hecha, texto, prioridad y (opcional) la etapa; tocarla la edita.
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import type { Prioridad, Tarea } from '@/datos/tipos';
import { colores, espacio, radios, texto } from '@/tema';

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
      <Text style={{ fontSize: 11, fontWeight: '700', color }}>{prioridad.toUpperCase()}</Text>
    </View>
  );
}

export function FilaTarea({ t, etapa, onMarcar }: { t: Tarea; etapa?: string; onMarcar: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) }}>
      <Casilla marcada={t.hecha} onPress={onMarcar} etiqueta={`Hecha: ${t.texto}`} />
      <Tactil onPress={() => router.push({ pathname: '/tarea', params: { id: t.id } })} estiloContenedor={{ flex: 1 }} estilo={{ gap: espacio(1) }}>
        <Text style={[texto.cuerpo, t.hecha ? { color: colores.textoTenue, textDecorationLine: 'line-through' } : null]}>{t.texto}</Text>
        {(!t.hecha || etapa) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), flexWrap: 'wrap' }}>
            {!t.hecha && <ChipPrioridad prioridad={t.prioridad} />}
            {etapa && (
              <Text style={[texto.secundario, { fontSize: 12, flexShrink: 1 }]} numberOfLines={1}>
                {etapa}
              </Text>
            )}
          </View>
        )}
      </Tactil>
    </View>
  );
}
