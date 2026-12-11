// Galería de fotos del avance de la obra (/fotos, opcional ?etapa=... para ver solo esa etapa).
// Agrupada por etapa (la actual primero) o por mes. Las fotos nuevas se guardan en la etapa actual
// (o la que se elija arriba). Tocar una foto abre el visor, donde se pasa de una a otra deslizando.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { BotonFlotante } from '@/componentes/BotonFlotante';
import { Tactil } from '@/componentes/BotonTactil';
import { AvisoSubida, ImagenFoto, useSubirFotos } from '@/componentes/fotos';
import { ChipEnCurso, Opciones, Selector } from '@/componentes/formulario';
import { Tarjeta } from '@/componentes/Tarjeta';
import { useDatos } from '@/datos/DatosProvider';
import { gruposGaleria, type VistaGaleria } from '@/datos/fotos';
import { colores, espacio, tam, texto } from '@/tema';

const COLUMNAS = 3;
const VISTAS = { 'Por etapa': 'etapa', 'Por fecha': 'fecha' } as const satisfies Record<string, VistaGaleria>;
type NombreVista = keyof typeof VISTAS;

export default function PantallaFotos() {
  const params = useLocalSearchParams<{ etapa?: string }>();
  const { datos } = useDatos();
  const etapas = datos?.etapas ?? [];
  const soloEtapa = etapas.find((e) => e.id === params.etapa) ?? null;
  const [nombreVista, setNombreVista] = useState<NombreVista>('Por etapa');
  const vista = VISTAS[nombreVista];
  // Adónde van las fotos nuevas: la etapa que se está mirando o, si no, la etapa actual.
  const [etapaSubida, setEtapaSubida] = useState<string | null>(soloEtapa?.id ?? datos?.etapa_actual_id ?? null);
  const { elegir, progreso, selector } = useSubirFotos(etapaSubida);
  if (!datos) return null;

  const grupos = gruposGaleria(datos, soloEtapa ? 'fecha' : vista, soloEtapa?.id);
  const etapaActual = etapas.find((e) => e.id === datos.etapa_actual_id);
  const abrir = (id: string) =>
    router.push({ pathname: '/foto', params: { id, vista: soloEtapa ? 'fecha' : vista, ...(soloEtapa ? { etapa: soloEtapa.id } : {}) } });

  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo }}>
      <Stack.Screen options={{ title: soloEtapa ? soloEtapa.nombre : 'Fotos de la obra' }} />
      {selector}
      <ScrollView contentContainerStyle={{ padding: espacio(4), paddingBottom: 120, gap: espacio(5) }}>
        <AvisoSubida progreso={progreso} />

        {etapas.length > 0 && (
          <Selector
            etiqueta="Las fotos nuevas se guardan en"
            opciones={etapas.map((e) => e.nombre)}
            valor={etapas.find((e) => e.id === etapaSubida)?.nombre ?? null}
            onCambio={(nombre) => setEtapaSubida(etapas.find((e) => e.nombre === nombre)?.id ?? null)}
            opcional
            textoVacio="Sin etapa"
            textoNinguna="Sin etapa"
            destacada={etapaActual?.nombre}
          />
        )}

        {!soloEtapa && datos.fotos.length > 0 && (
          <Opciones opciones={Object.keys(VISTAS) as NombreVista[]} valor={nombreVista} onCambio={(v) => v && setNombreVista(v)} />
        )}

        {grupos.length === 0 && (
          <Tarjeta estilo={{ alignItems: 'center', paddingVertical: espacio(10), gap: espacio(3) }}>
            <Ionicons name="images-outline" size={44} color={colores.textoTenue} />
            <Text style={[texto.secundario, { textAlign: 'center' }]}>{soloEtapa ? 'Todavía no hay fotos de esta etapa.' : 'Todavía no hay fotos de la obra.'}</Text>
            <Text style={[texto.secundario, { fontSize: tam(14), textAlign: 'center' }]}>Tocá “Agregar fotos” para sacar o elegir fotos.</Text>
          </Tarjeta>
        )}

        {grupos.map((g) => (
          <View key={g.clave} style={{ gap: espacio(2) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), paddingHorizontal: espacio(1) }}>
              <Text style={[texto.subtitulo, { flexShrink: 1 }]} numberOfLines={2}>{g.titulo}</Text>
              {g.enCurso && <ChipEnCurso />}
              <Text style={[texto.secundario, { marginLeft: 'auto', flexShrink: 0 }]}>{g.fotos.length}</Text>
            </View>
            <View style={{ gap: 3 }}>
              {Array.from({ length: Math.ceil(g.fotos.length / COLUMNAS) }, (_, fila) => (
                <View key={fila} style={{ flexDirection: 'row', gap: 3 }}>
                  {Array.from({ length: COLUMNAS }, (_, col) => {
                    const f = g.fotos[fila * COLUMNAS + col];
                    return f ? (
                      <Tactil key={f.id} onPress={() => abrir(f.id)} estiloContenedor={{ flex: 1 }} estilo={{ aspectRatio: 1 }}>
                        <ImagenFoto ruta={f.archivo} alto="100%" redondeo={6} />
                      </Tactil>
                    ) : (
                      <View key={col} style={{ flex: 1 }} />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
      {!progreso && <BotonFlotante etiqueta="Agregar fotos" onPress={elegir} />}
    </View>
  );
}
