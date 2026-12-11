// Tarea por hacer: nueva (/tarea, opcionalmente ?etapa=...) o edición (/tarea?id=...): texto, etapa, prioridad,
// estado y borrado. Una tarea nueva va por defecto a la etapa en la que se está trabajando.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Acciones, Campo, Formulario, Opciones, Seccion, Selector } from '@/componentes/formulario';
import { useGuardado } from '@/componentes/useGuardado';
import { useDatos } from '@/datos/DatosProvider';
import { nuevoId } from '@/datos/formato';
import { ubicarTarea } from '@/datos/tareas';
import { PRIORIDADES, type Prioridad, type Tarea } from '@/datos/tipos';

const ESTADOS = ['Por hacer', 'Hecha'] as const;

export default function FormularioTarea() {
  const params = useLocalSearchParams<{ id?: string; etapa?: string }>();
  const { datos } = useDatos();
  const etapas = datos?.etapas ?? [];
  const existente = datos?.tareas.find((t) => t.id === params.id);
  const etapaInicial = etapas.find((e) => e.id === (existente ? existente.etapa_id : (params.etapa ?? datos?.etapa_actual_id)));

  const [textoTarea, setTextoTarea] = useState(existente?.texto ?? '');
  const [etapa, setEtapa] = useState<string | null>(etapaInicial?.nombre ?? null);
  const [prioridad, setPrioridad] = useState<Prioridad | null>(existente?.prioridad ?? 'Media');
  const [estado, setEstado] = useState<(typeof ESTADOS)[number] | null>(existente?.hecha ? 'Hecha' : 'Por hacer');
  const { guardando, error, setError, ejecutar } = useGuardado('/tareas');

  function guardar() {
    const limpio = textoTarea.trim();
    if (!limpio) return setError('Escribí la tarea.');
    const tarea: Tarea = {
      id: existente?.id ?? nuevoId(),
      etapa_id: etapas.find((e) => e.nombre === etapa)?.id ?? null,
      texto: limpio,
      prioridad: prioridad ?? 'Media',
      hecha: estado === 'Hecha',
    };
    void ejecutar(
      (d) => ({ ...d, tareas: ubicarTarea(d.tareas, tarea) }),
      `${existente ? 'Editar' : 'Nueva'} tarea: ${limpio}`,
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
      <Seccion>
        <Campo etiqueta="Tarea" valor={textoTarea} onCambio={setTextoTarea} placeholder="Ej: Marcar el replanteo con hilos" multilinea />
        <Opciones etiqueta="Prioridad" opciones={PRIORIDADES} valor={prioridad} onCambio={setPrioridad} />
        {existente && <Opciones etiqueta="Estado" opciones={ESTADOS} valor={estado} onCambio={setEstado} />}
      </Seccion>
      {etapas.length > 0 && (
        <Seccion retraso={60}>
          <Selector etiqueta="Etapa (opcional)" opciones={etapas.map((e) => e.nombre)} valor={etapa} onCambio={setEtapa} opcional textoVacio="General (sin etapa)" destacada={etapas.find((e) => e.id === datos?.etapa_actual_id)?.nombre} />
        </Seccion>
      )}
    </Formulario>
  );
}
