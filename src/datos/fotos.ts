// Fotos del avance de la obra: se achican en el celular (JPEG de 1600 px como máximo, unos 300 KB) y se suben
// como archivos al repositorio privado; datos.json solo guarda la ruta, la fecha, la etapa y la descripción.
import { hoyISO, mesYAnio, nuevoId } from './formato';
import { borrarArchivo, descargarArchivo, subirArchivo, type ConfigGitHub } from './github';
import type { BaseDatos, Foto } from './tipos';

const LADO_MAXIMO = 1600;
const CALIDAD = 0.82;

// Achica la imagen y la devuelve como JPEG en base64 (sin el prefijo "data:").
// Safari ya respeta la orientación de la cámara al dibujar, así que no hace falta leer el EXIF.
async function achicar(archivo: File): Promise<string> {
  const origen = URL.createObjectURL(archivo);
  try {
    const imagen = await new Promise<HTMLImageElement>((resolver, rechazar) => {
      const img = new Image();
      img.onload = () => resolver(img);
      img.onerror = () => rechazar(new Error(`No se pudo leer la imagen ${archivo.name}`));
      img.src = origen;
    });
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.naturalWidth, imagen.naturalHeight));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.naturalWidth * escala);
    lienzo.height = Math.round(imagen.naturalHeight * escala);
    const contexto = lienzo.getContext('2d');
    if (!contexto) throw new Error('El navegador no pudo procesar la imagen.');
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    return lienzo.toDataURL('image/jpeg', CALIDAD).split(',')[1] ?? '';
  } finally {
    URL.revokeObjectURL(origen);
  }
}

// Imágenes ya descargadas (o recién subidas) en esta sesión, por ruta: se bajan una sola vez.
const cache = new Map<string, Promise<string>>();

export function urlFoto(config: ConfigGitHub, ruta: string): Promise<string> {
  let url = cache.get(ruta);
  if (!url) {
    url = descargarArchivo(config, ruta).then((blob) => URL.createObjectURL(blob));
    // Si falla, se olvida para poder reintentar.
    url.catch(() => cache.delete(ruta));
    cache.set(ruta, url);
  }
  return url;
}

// Sube una foto y devuelve su registro (todavía sin guardar en datos.json).
export async function subirFoto(config: ConfigGitHub, archivo: File, etapaId: string | null): Promise<Foto> {
  const base64 = await achicar(archivo);
  const id = nuevoId();
  const fecha = hoyISO();
  const ruta = `fotos/${fecha.slice(0, 7)}/${id}.jpg`;
  await subirArchivo(config, ruta, base64, `Foto de obra ${fecha}`);
  cache.set(ruta, Promise.resolve(`data:image/jpeg;base64,${base64}`));
  return { id, fecha, etapa_id: etapaId, descripcion: null, archivo: ruta };
}

export async function borrarFoto(config: ConfigGitHub, foto: Foto): Promise<void> {
  await borrarArchivo(config, foto.archivo, `Eliminar foto ${foto.fecha}`);
  cache.delete(foto.archivo);
}

// Cómo se agrupa la galería: por etapa (la actual primero, después el orden de la obra, "Sin etapa" al final)
// o por mes. La misma lista ordenada la usa el visor para pasar de una foto a la siguiente.
export type VistaGaleria = 'etapa' | 'fecha';

export interface GrupoFotos {
  clave: string;
  titulo: string;
  enCurso: boolean;
  fotos: Foto[];
}

export function gruposGaleria(datos: BaseDatos, vista: VistaGaleria, etapaId?: string | null): GrupoFotos[] {
  const fotos = datos.fotos.filter((f) => !etapaId || f.etapa_id === etapaId).sort((a, b) => b.fecha.localeCompare(a.fecha));
  if (vista === 'fecha') {
    const meses = new Map<string, Foto[]>();
    for (const f of fotos) meses.set(f.fecha.slice(0, 7), [...(meses.get(f.fecha.slice(0, 7)) ?? []), f]);
    return [...meses.entries()].map(([mes, lista]) => ({ clave: mes, titulo: mesYAnio(`${mes}-01`), enCurso: false, fotos: lista }));
  }
  const actual = datos.etapas.find((e) => e.id === datos.etapa_actual_id);
  const etapas = actual ? [actual, ...datos.etapas.filter((e) => e !== actual)] : datos.etapas;
  const grupos: GrupoFotos[] = etapas.map((e) => ({ clave: e.id, titulo: e.nombre, enCurso: e === actual, fotos: fotos.filter((f) => f.etapa_id === e.id) }));
  const sinEtapa = fotos.filter((f) => !datos.etapas.some((e) => e.id === f.etapa_id));
  grupos.push({ clave: 'sin-etapa', titulo: 'Sin etapa', enCurso: false, fotos: sinEtapa });
  return grupos.filter((g) => g.fotos.length > 0);
}
