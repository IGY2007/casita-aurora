// Galería de fotos del avance de la obra (/fotos, opcional ?etapa=...), agrupadas por mes y filtrables por etapa.
// Las fotos nuevas se cargan en la etapa filtrada o, si no hay filtro, en la etapa actual.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { BotonFlotante } from '@/componentes/BotonFlotante';
import { Tactil } from '@/componentes/BotonTactil';
import { AvisoSubida, ImagenFoto, useSubirFotos } from '@/componentes/fotos';
import { Opciones } from '@/componentes/formulario';
import { Tarjeta } from '@/componentes/Tarjeta';
import { useDatos } from '@/datos/DatosProvider';
import { mesYAnio } from '@/datos/formato';
import type { Foto } from '@/datos/tipos';
import { colores, espacio, tam, texto } from '@/tema';

const TODAS = 'Todas';
const COLUMNAS = 3;

export default function PantallaFotos() {
  const params = useLocalSearchParams<{ etapa?: string }>();
  const { datos } = useDatos();
  const etapas = datos?.etapas ?? [];
  const [filtro, setFiltro] = useState<string | null>(etapas.find((e) => e.id === params.etapa)?.nombre ?? TODAS);
  const etapaFiltrada = etapas.find((e) => e.nombre === filtro);
  const { elegir, progreso, selector } = useSubirFotos(etapaFiltrada?.id ?? datos?.etapa_actual_id ?? null);
  if (!datos) return null;

  const conFotos = etapas.filter((e) => datos.fotos.some((f) => f.etapa_id === e.id));
  const visibles = datos.fotos.filter((f) => !etapaFiltrada || f.etapa_id === etapaFiltrada.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const meses = new Map<string, Foto[]>();
  for (const f of visibles) meses.set(f.fecha.slice(0, 7), [...(meses.get(f.fecha.slice(0, 7)) ?? []), f]);

  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo }}>
      <Stack.Screen options={{ title: 'Fotos de la obra' }} />
      {selector}
      <ScrollView contentContainerStyle={{ padding: espacio(4), paddingBottom: 120, gap: espacio(4) }}>
        <AvisoSubida progreso={progreso} />

        {conFotos.length > 0 && (
          <Opciones opciones={[TODAS, ...new Set([...conFotos.map((e) => e.nombre), ...(etapaFiltrada ? [etapaFiltrada.nombre] : [])])]} valor={filtro} onCambio={(v) => setFiltro(v ?? TODAS)} />
        )}

        {visibles.length === 0 && (
          <Tarjeta estilo={{ alignItems: 'center', paddingVertical: espacio(10), gap: espacio(3) }}>
            <Ionicons name="images-outline" size={44} color={colores.textoTenue} />
            <Text style={texto.secundario}>{etapaFiltrada ? 'Todavía no hay fotos de esta etapa.' : 'Todavía no hay fotos de la obra.'}</Text>
            <Text style={[texto.secundario, { fontSize: tam(13) }]}>Tocá el botón + para sacar o elegir fotos.</Text>
          </Tarjeta>
        )}

        {[...meses.entries()].map(([mes, fotos]) => (
          <View key={mes} style={{ gap: espacio(2) }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: espacio(1) }}>
              <Text style={texto.etiqueta}>{mesYAnio(`${mes}-01`)}</Text>
              <Text style={texto.etiqueta}>{fotos.length}</Text>
            </View>
            {Array.from({ length: Math.ceil(fotos.length / COLUMNAS) }, (_, fila) => (
              <View key={fila} style={{ flexDirection: 'row', gap: espacio(2) }}>
                {Array.from({ length: COLUMNAS }, (_, col) => {
                  const f = fotos[fila * COLUMNAS + col];
                  return f ? (
                    <Tactil key={f.id} onPress={() => router.push({ pathname: '/foto', params: { id: f.id } })} estiloContenedor={{ flex: 1 }} estilo={{ aspectRatio: 1 }}>
                      <ImagenFoto ruta={f.archivo} alto="100%" />
                    </Tactil>
                  ) : (
                    <View key={col} style={{ flex: 1 }} />
                  );
                })}
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
      {!progreso && <BotonFlotante etiqueta="Agregar fotos" onPress={elegir} />}
    </View>
  );
}
