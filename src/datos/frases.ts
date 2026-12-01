// Frases motivacionales de obra; se muestra una distinta cada día en el Resumen.
export const FRASES = [
  'Ladrillo a ladrillo se levanta una casa. Hoy sumás uno más.',
  'Los buenos cimientos no se ven, pero sostienen todo. Lo mismo pasa con la constancia.',
  'Medí dos veces, cortá una.',
  'Cada clavo cuenta. Cada día también.',
  'No hay techo sin paredes, ni paredes sin platea: todo a su tiempo.',
  'La casa de tus sueños se construye con las manos de hoy.',
  'Despacio y bien nivelado llega más lejos que rápido y torcido.',
  'El barro de hoy es el hogar de mañana.',
  'Una obra no se termina en un día, pero se avanza todos los días.',
  'Detrás de cada pared derecha hay alguien que no se rindió.',
  'Lo que se hace con cariño dura toda la vida.',
  'Hoy es un gran día para avanzar un poquito más.',
  'Primero el plano, después el sueño, y al final, la llave en la mano.',
  'Las manos cansadas construyen las mejores casas.',
  'Toda gran casa empezó con una estaca y un hilo.',
  'Paso a paso, etapa por etapa: Casita Aurora va tomando forma.',
  'El esfuerzo de hoy va a ser el fuego de la estufa de mañana.',
  'Trabajar en familia hace que cada ladrillo pese menos.',
  'Si el nivel marca derecho, vas por buen camino.',
  'No importa lo lento que vayas, mientras no pares.',
] as const;

// La frase cambia una vez por día (día del año), igual en todos los celulares.
export function fraseDelDia(fecha: Date = new Date()): string {
  const inicioAnio = new Date(fecha.getFullYear(), 0, 0);
  const dia = Math.floor((fecha.getTime() - inicioAnio.getTime()) / 86400000);
  return FRASES[dia % FRASES.length] ?? FRASES[0];
}
