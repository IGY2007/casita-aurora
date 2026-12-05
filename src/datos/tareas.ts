// Orden de las tareas por hacer: primero por etapa (en el orden de la obra; las tareas sin etapa al final)
// y dentro de cada etapa por prioridad (alta, media, baja), respetando el orden en que se cargaron.
import { PRIORIDADES, type BaseDatos, type Prioridad, type Tarea } from './tipos';

export const pesoPrioridad = (p: Prioridad) => PRIORIDADES.indexOf(p);

export function ordenarTareas(datos: BaseDatos, tareas: Tarea[] = datos.tareas): Tarea[] {
  const posEtapa = new Map(datos.etapas.map((e, i) => [e.id, i]));
  const posTarea = new Map(datos.tareas.map((t, i) => [t.id, i]));
  const etapa = (t: Tarea) => (t.etapa_id === null ? Infinity : (posEtapa.get(t.etapa_id) ?? Infinity));
  return [...tareas].sort(
    (a, b) => etapa(a) - etapa(b) || pesoPrioridad(a.prioridad) - pesoPrioridad(b.prioridad) || (posTarea.get(a.id) ?? 0) - (posTarea.get(b.id) ?? 0),
  );
}

// Lo próximo que hay que hacer: la primera tarea pendiente en ese orden.
export function proximaTarea(datos: BaseDatos): Tarea | undefined {
  return ordenarTareas(
    datos,
    datos.tareas.filter((t) => !t.hecha),
  )[0];
}
