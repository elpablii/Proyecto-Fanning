// Los feriados nacionales de Chile, calculados para cualquier año con las reglas de la ley: así salen en
// el calendario sin pedirle nada a nadie. Son siempre los de Chile, aunque se elija otra zona
// horaria. No están los regionales (Arica, Chillán) ni los de elecciones, que se fijan cada vez.
// Los textos van en español: quien los muestra los pasa por tr().
export interface Feriado {
  nombre: string;
  detalle: string;
}

const DIA = 86_400_000;
const utc = (anio: number, mes: number, dia: number) => new Date(Date.UTC(anio, mes - 1, dia));
const iso = (f: Date) => f.toISOString().slice(0, 10);
const mover = (f: Date, dias: number) => new Date(f.getTime() + dias * DIA);

// Domingo de Pascua (algoritmo gregoriano anónimo).
export function pascua(anio: number): Date {
  const a = anio % 19, b = Math.floor(anio / 100), c = anio % 100;
  const d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return utc(anio, Math.floor(n / 31), (n % 31) + 1);
}

// Ley 19.668: de martes a jueves se adelanta al lunes de esa semana; el viernes pasa al lunes siguiente.
function alLunes(f: Date): Date {
  const d = f.getUTCDay();
  return d >= 2 && d <= 4 ? mover(f, 1 - d) : d === 5 ? mover(f, 3) : f;
}

// Ley 20.299: si cae martes se adelanta al viernes anterior; si cae miércoles pasa al viernes siguiente.
function iglesiasEvangelicas(anio: number): Date {
  const f = utc(anio, 10, 31), d = f.getUTCDay();
  return d === 2 ? mover(f, -4) : d === 3 ? mover(f, 2) : f;
}

const porAnio = new Map<number, Record<string, Feriado>>();

// Los feriados de un año: "2027-09-18" -> feriado.
export function feriadosDe(anio: number): Record<string, Feriado> {
  const listos = porAnio.get(anio);
  if (listos) return listos;
  const f: Record<string, Feriado> = {};
  const poner = (fecha: Date, nombre: string, detalle: string) => { f[iso(fecha)] = { nombre, detalle }; };
  const domingo = pascua(anio);

  poner(utc(anio, 1, 1), 'Año Nuevo', 'El primer día del año.');
  // Ley 20.983: el 2 de enero, cuando cae lunes.
  if (utc(anio, 1, 2).getUTCDay() === 1) poner(utc(anio, 1, 2), 'Día adicional de Año Nuevo', 'El 2 de enero también es feriado cuando cae lunes.');
  poner(mover(domingo, -2), 'Viernes Santo', 'Semana Santa: recuerda la crucifixión de Jesús.');
  poner(mover(domingo, -1), 'Sábado Santo', 'Semana Santa: la víspera del Domingo de Resurrección.');
  poner(utc(anio, 5, 1), 'Día del Trabajo', 'El día internacional de las trabajadoras y los trabajadores.');
  poner(utc(anio, 5, 21), 'Día de las Glorias Navales', 'Recuerda el Combate Naval de Iquique, de 1879.');
  // Ley 21.357: el día del solsticio de invierno en Chile. Este patrón vale de 2022 a 2049.
  poner(utc(anio, 6, anio % 4 < 2 ? 20 : 21), 'Día Nacional de los Pueblos Indígenas', 'Se celebra con el solsticio de invierno, en torno al We Tripantu.');
  poner(alLunes(utc(anio, 6, 29)), 'San Pedro y San Pablo', 'La fiesta de los dos apóstoles, patronos de los pescadores.');
  poner(utc(anio, 7, 16), 'Día de la Virgen del Carmen', 'La patrona de Chile.');
  poner(utc(anio, 8, 15), 'Asunción de la Virgen', 'Fiesta católica de la Asunción de María.');
  poner(utc(anio, 9, 18), 'Independencia Nacional', '¡Felices Fiestas Patrias! Recuerda la Primera Junta Nacional de Gobierno, de 1810.');
  poner(utc(anio, 9, 19), 'Día de las Glorias del Ejército', 'El segundo día de las Fiestas Patrias.');
  // Leyes 20.215 y 20.983: el 17 cuando cae lunes o viernes, y el 20 cuando cae viernes.
  for (const [dia, semana] of [[17, [1, 5]], [20, [5]]] as const) {
    const fecha = utc(anio, 9, dia);
    if ((semana as readonly number[]).includes(fecha.getUTCDay())) poner(fecha, 'Día adicional de Fiestas Patrias', 'Un día más para celebrar las Fiestas Patrias.');
  }
  poner(alLunes(utc(anio, 10, 12)), 'Encuentro de Dos Mundos', 'Recuerda la llegada de Colón a América, en 1492.');
  poner(iglesiasEvangelicas(anio), 'Día de las Iglesias Evangélicas y Protestantes', 'Recuerda el inicio de la Reforma protestante, en 1517.');
  poner(utc(anio, 11, 1), 'Día de Todos los Santos', 'El día de visitar y recordar a quienes ya no están.');
  poner(utc(anio, 12, 8), 'Inmaculada Concepción', 'Fiesta católica de la Virgen María.');
  poner(utc(anio, 12, 25), 'Navidad', '¡Feliz Navidad!');
  porAnio.set(anio, f);
  return f;
}

export const feriadoDe = (fecha: string): Feriado | undefined => feriadosDe(Number(fecha.slice(0, 4)))[fecha];
