// Tarea del checklist de una etapa: nueva (/tarea?etapa=...) o edición (/tarea?id=...), con borrado.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Acciones, Campo, Formulario, Opciones, Seccion } from '@/componentes/formulario';
import { useGuardado } from '@/componentes/useGuardado';
import { useDatos } from '@/datos/DatosProvider';
import { nuevoId } from '@/datos/formato';
import type { Tarea } from '@/datos/tipos';

const ESTADOS = ['Por hacer', 'Hecha'] as const;

export default function FormularioTarea() {
  const params = useLocalSearchParams<{ id?: string; etapa?: string }>();
  const { datos } = useDatos();
  const existente = datos?.tareas.find((t) => t.id === params.id);
  const etapaId = existente?.etapa_id ?? params.etapa;
  const etapa = datos?.etapas.find((e) => e.id === etapaId);

  const [textoTarea, setTextoTarea] = useState(existente?.texto ?? '');
  const [estado, setEstado] = useState<(typeof ESTADOS)[number] | null>(existente?.hecha ? 'Hecha' : 'Por hacer');
  const { guardando, error, setError, ejecutar } = useGuardado('/etapas');

  function guardar() {
    const limpio = textoTarea.trim();
    if (!limpio) return setError('Escribí la tarea.');
    if (!etapa) return setError('La etapa ya no existe.');
    const tarea: Tarea = { id: existente?.id ?? nuevoId(), etapa_id: etapa.id, texto: limpio, hecha: estado === 'Hecha' };
    void ejecutar(
      (d) => ({ ...d, tareas: existente ? d.tareas.map((t) => (t.id === tarea.id ? tarea : t)) : [...d.tareas, tarea] }),
      `${existente ? 'Editar' : 'Nueva'} tarea (${etapa.nombre}): ${limpio}`,
      existente ? 'Tarea actualizada' : 'Tarea agregada',
    );
  }

  function eliminar() {
    if (!existente) return;
    void ejecutar((d) => ({ ...d, tareas: d.tareas.filter((t) => t.id !== existente.id) }), `Eliminar tarea: ${existente.texto}`, 'Tarea eliminada');
  }

  return (
    <Formulario pie={<Acciones guardando={guardando} error={error} onGuardar={guardar} onEliminar={existente ? eliminar : undefined} />}>
      <Stack.Screen options={{ title: existente ? 'Editar tarea' : 'Nueva tarea' }} />
      <Seccion titulo={etapa?.nombre}>
        <Campo etiqueta="Tarea" valor={textoTarea} onCambio={setTextoTarea} placeholder="Ej: Marcar el replanteo con hilos" multilinea />
        {existente && <Opciones etiqueta="Estado" opciones={ESTADOS} valor={estado} onCambio={setEstado} />}
      </Seccion>
    </Formulario>
  );
}
