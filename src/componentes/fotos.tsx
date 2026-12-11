// Piezas de las fotos de la obra: miniatura que se descarga sola, hilera de miniaturas y el selector
// para subir fotos (en el iPhone ofrece sacar una foto o elegir de la galería, varias a la vez).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { createElement, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Text, View, type DimensionValue } from 'react-native';

import { useDatos } from '@/datos/DatosProvider';
import { subirFoto, urlFoto } from '@/datos/fotos';
import type { Foto } from '@/datos/tipos';
import { colores, espacio, radios, tam, texto } from '@/tema';

import { useAviso } from './Aviso';
import { Tactil } from './BotonTactil';

// URL para mostrar la imagen (null mientras descarga; 'error' si no se pudo).
export function useUrlFoto(ruta: string): string | null | 'error' {
  const { config } = useDatos();
  const [url, setUrl] = useState<string | null | 'error'>(null);
  useEffect(() => {
    if (!config) return;
    let vigente = true;
    setUrl(null);
    urlFoto(config, ruta)
      .then((u) => vigente && setUrl(u))
      .catch(() => vigente && setUrl('error'));
    return () => {
      vigente = false;
    };
  }, [config, ruta]);
  return url;
}

export function ImagenFoto({ ruta, ancho = '100%', alto, redondeo = radios.campo, contener, fondo = colores.borde }: {
  ruta: string;
  ancho?: DimensionValue;
  alto: DimensionValue;
  redondeo?: number;
  contener?: boolean; // mostrar la foto entera (sin recortar)
  fondo?: string;
}) {
  const url = useUrlFoto(ruta);
  return (
    <View style={{ width: ancho, height: alto, borderRadius: redondeo, overflow: 'hidden', backgroundColor: fondo, alignItems: 'center', justifyContent: 'center' }}>
      {url === null && <ActivityIndicator color={colores.textoSecundario} />}
      {url === 'error' && <Ionicons name="image-outline" size={24} color={colores.textoTenue} />}
      {url !== null && url !== 'error' && <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} resizeMode={contener ? 'contain' : 'cover'} />}
    </View>
  );
}

// Hilera de las últimas fotos (para el Resumen y el detalle de etapa); tocar abre la galería.
export function HileraFotos({ fotos, etapaId }: { fotos: Foto[]; etapaId?: string }) {
  const ultimas = [...fotos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 4);
  const abrir = () => router.push({ pathname: '/fotos', params: etapaId ? { etapa: etapaId } : {} });
  return (
    <Tactil onPress={abrir} estilo={{ flexDirection: 'row', gap: espacio(2) }}>
      {ultimas.map((f) => (
        <View key={f.id} style={{ flex: 1, aspectRatio: 1 }}>
          <ImagenFoto ruta={f.archivo} alto="100%" />
        </View>
      ))}
      {Array.from({ length: 4 - ultimas.length }, (_, i) => (
        <View key={i} style={{ flex: 1, aspectRatio: 1, borderRadius: radios.campo, backgroundColor: colores.fondo }} />
      ))}
    </Tactil>
  );
}

// Selector oculto de archivos + estado de la subida. `elegir()` abre la cámara o la galería.
export function useSubirFotos(etapaId: string | null) {
  const { config, guardar } = useDatos();
  const avisar = useAviso();
  const entrada = useRef<HTMLInputElement | null>(null);
  const [progreso, setProgreso] = useState<{ hechas: number; total: number } | null>(null);

  async function subir(archivos: File[]) {
    if (!config || archivos.length === 0) return;
    setProgreso({ hechas: 0, total: archivos.length });
    const nuevas: Foto[] = [];
    try {
      // De a una, para no saturar la conexión del celular.
      for (const archivo of archivos) {
        nuevas.push(await subirFoto(config, archivo, etapaId));
        setProgreso({ hechas: nuevas.length, total: archivos.length });
      }
    } catch (e) {
      avisar(e instanceof TypeError ? 'Sin conexión: no se subieron todas las fotos' : e instanceof Error ? e.message : 'No se pudo subir la foto');
    }
    if (nuevas.length > 0) {
      await guardar((d) => ({ ...d, fotos: [...d.fotos, ...nuevas] }), `Fotos de obra: ${nuevas.length}`)
        .then(() => avisar(nuevas.length === 1 ? 'Foto guardada' : `${nuevas.length} fotos guardadas`))
        .catch((e: unknown) => avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó'));
    }
    setProgreso(null);
  }

  const selector = createElement('input', {
    ref: entrada,
    type: 'file',
    accept: 'image/*',
    multiple: true,
    style: { display: 'none' },
    onChange: (e: { target: HTMLInputElement }) => {
      const archivos = Array.from(e.target.files ?? []);
      e.target.value = ''; // permite volver a elegir las mismas fotos
      void subir(archivos);
    },
  });

  return { elegir: () => entrada.current?.click(), progreso, selector };
}

export function AvisoSubida({ progreso }: { progreso: { hechas: number; total: number } | null }) {
  if (!progreso) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), backgroundColor: colores.acentoSuave, borderRadius: radios.campo, padding: espacio(3) }}>
      <ActivityIndicator color={colores.acento} />
      <Text style={[texto.cuerpo, { flex: 1, fontSize: tam(14) }]}>
        Subiendo {Math.min(progreso.hechas + 1, progreso.total)} de {progreso.total}…
      </Text>
    </View>
  );
}
