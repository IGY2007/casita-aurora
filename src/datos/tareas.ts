// Orden de las tareas: paso a paso, como se hace la obra. Primero por etapa (en el orden de la obra; las
// tareas sin etapa al final) y dentro de cada etapa en el orden de `datos.tareas` (orden de procedimiento,
// que se puede cambiar con las flechitas). La prioridad decide dónde entra una tarea nueva: antes de las de
// menor prioridad de su etapa.
import { PRIORIDADES, type BaseDatos, type Etapa, type Prioridad, type Tarea } from './tipos';

export const pesoPrioridad = (p: Prioridad) => PRIORIDADES.indexOf(p);

function posicionEtapa(etapas: Etapa[]) {
  const pos = new Map(etapas.map((e, i) => [e.id, i]));
  return (t: Tarea) => (t.etapa_id === null ? Infinity : (pos.get(t.etapa_id) ?? Infinity));
}

export function ordenarTareas(datos: BaseDatos, tareas: Tarea[] = datos.tareas): Tarea[] {
  const etapa = posicionEtapa(datos.etapas);
  const posTarea = new Map(datos.tareas.map((t, i) => [t.id, i]));
  return [...tareas].sort((a, b) => etapa(a) - etapa(b) || (posTarea.get(a.id) ?? 0) - (posTarea.get(b.id) ?? 0));
}

// Orden por etapa y prioridad (como antes de que existiera el orden de procedimiento); se usa al migrar a v6.
export function ordenarPorPrioridad(etapas: Etapa[], tareas: Tarea[]): Tarea[] {
  const etapa = posicionEtapa(etapas);
  const posTarea = new Map(tareas.map((t, i) => [t.id, i]));
  return [...tareas].sort(
    (a, b) => etapa(a) - etapa(b) || pesoPrioridad(a.prioridad) - pesoPrioridad(b.prioridad) || (posTarea.get(a.id) ?? 0) - (posTarea.get(b.id) ?? 0),
  );
}

// Pone la tarea (nueva o editada) en su lugar: antes de la primera pendiente de su etapa con menor prioridad,
// o después de la última de su etapa. Una tarea editada sin cambiar etapa ni prioridad se queda donde estaba.
export function ubicarTarea(tareas: Tarea[], tarea: Tarea): Tarea[] {
  const anterior = tareas.find((t) => t.id === tarea.id);
  if (anterior && anterior.etapa_id === tarea.etapa_id && anterior.prioridad === tarea.prioridad) {
    return tareas.map((t) => (t.id === tarea.id ? tarea : t));
  }
  const resto = tareas.filter((t) => t.id !== tarea.id);
  const deEtapa = resto.map((t, i) => ({ t, i })).filter(({ t }) => t.etapa_id === tarea.etapa_id);
  const menor = deEtapa.find(({ t }) => !t.hecha && pesoPrioridad(t.prioridad) > pesoPrioridad(tarea.prioridad));
  const ultima = deEtapa[deEtapa.length - 1];
  const indice = menor ? menor.i : ultima ? ultima.i + 1 : resto.length;
  return [...resto.slice(0, indice), tarea, ...resto.slice(indice)];
}

// Cambia una tarea pendiente de lugar con la pendiente anterior (-1) o siguiente (1) de su misma etapa.
export function moverTarea(datos: BaseDatos, id: string, direccion: -1 | 1): BaseDatos {
  const tarea = datos.tareas.find((t) => t.id === id);
  if (!tarea) return datos;
  const vecinas = ordenarTareas(
    datos,
    datos.tareas.filter((t) => !t.hecha && t.etapa_id === tarea.etapa_id),
  );
  const otra = vecinas[vecinas.findIndex((t) => t.id === id) + direccion];
  if (!otra) return datos;
  const i = datos.tareas.findIndex((t) => t.id === id);
  const j = datos.tareas.findIndex((t) => t.id === otra.id);
  const tareas = [...datos.tareas];
  [tareas[i], tareas[j]] = [tareas[j]!, tareas[i]!];
  return { ...datos, tareas };
}

// Lo próximo que hay que hacer: la primera tarea pendiente en ese orden.
export function proximaTarea(datos: BaseDatos): Tarea | undefined {
  return ordenarTareas(
    datos,
    datos.tareas.filter((t) => !t.hecha),
  )[0];
}
