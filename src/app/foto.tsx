// Visor de fotos de la obra (/foto?id=...&vista=etapa|fecha&etapa=...): la foto a pantalla completa y se pasa
// a la anterior o la siguiente deslizando el dedo (o con las flechas), en el mismo orden que la galería.
// Abajo, fecha, etapa y descripción; "Editar" permite cambiarlas o borrar la foto (también el archivo del repo).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAviso } from '@/componentes/Aviso';
import { BotonTactil } from '@/componentes/BotonTactil';
import { CampoFecha } from '@/componentes/CampoFecha';
import { Dialogo } from '@/componentes/Dialogo';
import { ImagenFoto } from '@/componentes/fotos';
import { Campo, ChipEnCurso, Selector } from '@/componentes/formulario';
import { useDatos } from '@/datos/DatosProvider';
import { esFechaValida, fechaCorta, textoONull } from '@/datos/formato';
import { borrarFoto, gruposGaleria, type VistaGaleria } from '@/datos/fotos';
import type { Foto } from '@/datos/tipos';
import { colores, espacio, radios, tam, texto } from '@/tema';

export default function PantallaFoto() {
  const params = useLocalSearchParams<{ id: string; vista?: string; etapa?: string }>();
  const { datos, config, guardar } = useDatos();
  const avisar = useAviso();
  const insets = useSafeAreaInsets();
  const { width: ancho } = useWindowDimensions();
  const [alto, setAlto] = useState(0);
  const desplazador = useRef<ScrollView>(null);

  // El orden se fija al abrir: si se cambia la etapa de una foto, no salta de lugar mientras se mira.
  const [orden, setOrden] = useState<string[] | null>(null);
  useEffect(() => {
    if (!datos || orden) return;
    const vista: VistaGaleria = params.vista === 'fecha' ? 'fecha' : 'etapa';
    const ids = gruposGaleria(datos, vista, params.etapa).flatMap((g) => g.fotos.map((f) => f.id));
    setOrden(ids.includes(params.id) ? ids : [params.id, ...ids]);
  }, [datos, orden, params.id, params.vista, params.etapa]);

  const fotos = (orden ?? []).map((id) => datos?.fotos.find((f) => f.id === id)).filter((f): f is Foto => f !== undefined);
  const [indice, setIndice] = useState(0);
  const [editando, setEditando] = useState(false);
  const [borrar, setBorrar] = useState(false);

  // Al tener el orden y el tamaño, se va a la foto que se tocó en la galería.
  const ubicada = useRef(false);
  useEffect(() => {
    if (ubicada.current || !orden || alto === 0) return;
    ubicada.current = true;
    const inicial = Math.max(0, orden.indexOf(params.id));
    setIndice(inicial);
    desplazador.current?.scrollTo({ x: inicial * ancho, animated: false });
  }, [orden, alto, ancho, params.id]);

  const actual = fotos[Math.min(indice, fotos.length - 1)];

  function alDeslizar(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const nuevo = Math.round(e.nativeEvent.contentOffset.x / ancho);
    if (nuevo !== indice) {
      setIndice(nuevo);
      setEditando(false);
    }
  }

  const ir = (i: number) => desplazador.current?.scrollTo({ x: i * ancho, animated: true });

  function eliminar() {
    setBorrar(false);
    if (!actual) return;
    const foto = actual;
    setEditando(false);
    if (fotos.length === 1) router.back();
    guardar((d) => ({ ...d, fotos: d.fotos.filter((f) => f.id !== foto.id) }), `Eliminar foto ${foto.fecha}`)
      .then(() => avisar('Foto eliminada'))
      .catch((e: unknown) => avisar(e instanceof Error ? `No se borró: ${e.message}` : 'No se borró'));
    // El archivo se borra aparte; si falla, solo queda ocupando lugar en el repositorio.
    if (config) borrarFoto(config, foto).catch(() => {});
  }

  return (
    <View style={{ flex: 1, backgroundColor: colores.destacado }}>
      <Stack.Screen
        options={{
          title: fotos.length > 1 ? `${Math.min(indice, fotos.length - 1) + 1} de ${fotos.length}` : 'Foto de la obra',
          headerStyle: { backgroundColor: colores.destacado },
          headerTintColor: colores.sobreDestacado,
        }}
      />

      <View style={{ flex: 1 }} onLayout={(e) => setAlto(e.nativeEvent.layout.height)}>
        {alto > 0 && (
          <ScrollView
            ref={desplazador}
            horizontal
            pagingEnabled
            scrollEnabled={!editando}
            showsHorizontalScrollIndicator={false}
            onScroll={alDeslizar}
            scrollEventThrottle={32}
          >
            {fotos.map((f, i) => (
              <View key={f.id} style={{ width: ancho, height: alto }}>
                {/* Solo se cargan la foto que se ve y las de al lado. */}
                {Math.abs(i - indice) <= 1 && <ImagenFoto ruta={f.archivo} alto="100%" redondeo={0} contener fondo="transparent" />}
              </View>
            ))}
          </ScrollView>
        )}
        {!editando && indice > 0 && <Flecha lado="izquierda" onPress={() => ir(indice - 1)} />}
        {!editando && indice < fotos.length - 1 && <Flecha lado="derecha" onPress={() => ir(indice + 1)} />}
      </View>

      {actual && (
        <View
          style={{
            backgroundColor: colores.tarjeta,
            borderTopLeftRadius: radios.tarjeta + 4,
            borderTopRightRadius: radios.tarjeta + 4,
            padding: espacio(4),
            paddingBottom: espacio(4) + insets.bottom,
            gap: espacio(3),
          }}
        >
          {editando ? (
            <EditarFoto key={actual.id} foto={actual} onListo={() => setEditando(false)} onBorrar={() => setBorrar(true)} />
          ) : (
            <InfoFoto foto={actual} onEditar={() => setEditando(true)} />
          )}
        </View>
      )}

      <Dialogo
        visible={borrar}
        titulo="¿Borrar esta foto?"
        mensaje="Se borra de la app para todos. No se puede deshacer."
        onCerrar={() => setBorrar(false)}
        opciones={[
          { texto: 'Sí, borrar la foto', variante: 'peligro', onPress: eliminar },
          { texto: 'Cancelar', variante: 'secundario', onPress: () => setBorrar(false) },
        ]}
      />
    </View>
  );
}

function Flecha({ lado, onPress }: { lado: 'izquierda' | 'derecha'; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={lado === 'izquierda' ? 'Foto anterior' : 'Foto siguiente'}
      style={{
        position: 'absolute',
        top: '50%',
        marginTop: -24,
        [lado === 'izquierda' ? 'left' : 'right']: espacio(2),
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colores.veloFuerte,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={lado === 'izquierda' ? 'chevron-back' : 'chevron-forward'} size={28} color={colores.sobreDestacado} />
    </Pressable>
  );
}

function InfoFoto({ foto, onEditar }: { foto: Foto; onEditar: () => void }) {
  const { datos } = useDatos();
  const etapa = datos?.etapas.find((e) => e.id === foto.etapa_id);
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: espacio(3) }}>
        <View style={{ flex: 1, gap: espacio(1) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), flexWrap: 'wrap' }}>
            <Text style={texto.subtitulo}>{etapa?.nombre ?? 'Sin etapa'}</Text>
            {etapa && etapa.id === datos?.etapa_actual_id && <ChipEnCurso />}
          </View>
          <Text style={texto.secundario}>{fechaCorta(foto.fecha)}</Text>
        </View>
        <Pressable
          onPress={onEditar}
          style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(1), backgroundColor: colores.fondo, borderRadius: radios.chip, paddingHorizontal: espacio(3), paddingVertical: espacio(2) }}
        >
          <Ionicons name="create-outline" size={20} color={colores.texto} />
          <Text style={[texto.cuerpo, { fontWeight: '600' }]}>Editar</Text>
        </Pressable>
      </View>
      {foto.descripcion ? <Text style={[texto.cuerpo, { fontSize: tam(16) }]} numberOfLines={4}>{foto.descripcion}</Text> : null}
    </>
  );
}

function EditarFoto({ foto, onListo, onBorrar }: { foto: Foto; onListo: () => void; onBorrar: () => void }) {
  const { datos, guardar } = useDatos();
  const avisar = useAviso();
  const etapas = datos?.etapas ?? [];
  const [fecha, setFecha] = useState(foto.fecha);
  const [etapa, setEtapa] = useState<string | null>(etapas.find((e) => e.id === foto.etapa_id)?.nombre ?? null);
  const [descripcion, setDescripcion] = useState(foto.descripcion ?? '');
  const [error, setError] = useState<string | null>(null);

  function confirmar() {
    if (!esFechaValida(fecha)) return setError('Elegí una fecha válida.');
    const editada: Foto = { ...foto, fecha, etapa_id: etapas.find((e) => e.nombre === etapa)?.id ?? null, descripcion: textoONull(descripcion) };
    onListo();
    guardar((d) => ({ ...d, fotos: d.fotos.map((f) => (f.id === foto.id ? editada : f)) }), `Editar foto ${fecha}`)
      .then(() => avisar('Foto actualizada'))
      .catch((e: unknown) => avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó'));
  }

  return (
    <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: espacio(3) }} keyboardShouldPersistTaps="handled">
      <Campo etiqueta="Descripción" valor={descripcion} onCambio={setDescripcion} placeholder="Ej: Platea lista para el colado" multilinea />
      <CampoFecha etiqueta="Fecha" valor={fecha} onCambio={setFecha} />
      {etapas.length > 0 && (
        <Selector
          etiqueta="Etapa"
          opciones={etapas.map((e) => e.nombre)}
          valor={etapa}
          onCambio={setEtapa}
          opcional
          textoVacio="Sin etapa"
          textoNinguna="Sin etapa"
          destacada={etapas.find((e) => e.id === datos?.etapa_actual_id)?.nombre}
        />
      )}
      {error && <Text style={[texto.secundario, { color: colores.peligro }]}>{error}</Text>}
      <BotonTactil titulo="Guardar" icono="checkmark" onPress={confirmar} />
      <View style={{ flexDirection: 'row', gap: espacio(2) }}>
        <View style={{ flex: 1 }}>
          <BotonTactil titulo="Cancelar" variante="secundario" onPress={onListo} />
        </View>
        <View style={{ flex: 1 }}>
          <BotonTactil titulo="Borrar" icono="trash-outline" variante="peligro" onPress={onBorrar} />
        </View>
      </View>
    </ScrollView>
  );
}
