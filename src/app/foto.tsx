// Una foto de la obra (/foto?id=...): la imagen entera, con fecha, etapa y descripción editables, y borrado
// (se quita de datos.json y se borra el archivo del repositorio).
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ImagenFoto } from '@/componentes/fotos';
import { CampoFecha } from '@/componentes/CampoFecha';
import { Acciones, Campo, Formulario, Opciones, Seccion, Selector } from '@/componentes/formulario';
import { useGuardado } from '@/componentes/useGuardado';
import { useDatos } from '@/datos/DatosProvider';
import { esFechaValida, textoONull } from '@/datos/formato';
import { borrarFoto } from '@/datos/fotos';
import type { Foto } from '@/datos/tipos';
import { radios } from '@/tema';

export default function PantallaFoto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { datos, config } = useDatos();
  const etapas = datos?.etapas ?? [];
  const foto = datos?.fotos.find((f) => f.id === id);

  const [fecha, setFecha] = useState(foto?.fecha ?? '');
  const [etapa, setEtapa] = useState<string | null>(etapas.find((e) => e.id === foto?.etapa_id)?.nombre ?? null);
  const [descripcion, setDescripcion] = useState(foto?.descripcion ?? '');
  const { guardando, error, setError, ejecutar } = useGuardado('/fotos');

  if (!foto) return null;
  const actual = foto;

  function guardar() {
    if (!esFechaValida(fecha)) return setError('Elegí una fecha válida.');
    const editada: Foto = { ...actual, fecha, etapa_id: etapas.find((e) => e.nombre === etapa)?.id ?? null, descripcion: textoONull(descripcion) };
    void ejecutar((d) => ({ ...d, fotos: d.fotos.map((f) => (f.id === actual.id ? editada : f)) }), `Editar foto ${fecha}`, 'Foto actualizada');
  }

  function eliminar() {
    void ejecutar((d) => ({ ...d, fotos: d.fotos.filter((f) => f.id !== actual.id) }), `Eliminar foto ${actual.fecha}`, 'Foto eliminada');
    // El archivo se borra aparte; si falla, solo queda ocupando lugar en el repositorio.
    if (config) borrarFoto(config, actual).catch(() => {});
  }

  return (
    <Formulario pie={<Acciones guardando={guardando} error={error} onGuardar={guardar} onEliminar={eliminar} />}>
      <Stack.Screen options={{ title: 'Foto de la obra' }} />
      <ImagenFoto ruta={foto.archivo} alto={420} redondeo={radios.tarjeta} contener />
      <Seccion retraso={60}>
        <Campo etiqueta="Descripción" valor={descripcion} onCambio={setDescripcion} placeholder="Ej: Platea lista para el colado" multilinea />
        <CampoFecha etiqueta="Fecha" valor={fecha} onCambio={setFecha} />
        {etapas.length > 0 && <Selector etiqueta="Etapa" opciones={etapas.map((e) => e.nombre)} valor={etapa} onCambio={setEtapa} opcional textoVacio="Sin etapa" />}
      </Seccion>
    </Formulario>
  );
}
