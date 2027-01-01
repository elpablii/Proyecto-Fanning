// La zona horaria de la página: la de Santiago de Chile, o la que se elija (queda en el navegador).
// De ella salen el reloj y qué día es hoy (cumpleaños, Reina o Rey del día, palabra del día).
export const ZONA_BASE = 'America/Santiago';
export const CLAVE_ZONA = 'zona';

const avisos = new Set<() => void>();
export function suscribirZona(aviso: () => void) {
  avisos.add(aviso);
  return () => { avisos.delete(aviso); };
}

function valida(zona: string): boolean {
  try { new Intl.DateTimeFormat('es', { timeZone: zona }); return true; } catch { return false; }
}

let elegida: string | null = null;
export function zonaActual(): string {
  if (elegida === null) {
    let guardada: string | null = null;
    try { guardada = localStorage.getItem(CLAVE_ZONA); } catch { /* sin almacenamiento */ }
    elegida = guardada && valida(guardada) ? guardada : ZONA_BASE;
  }
  return elegida;
}

export function cambiarZona(zona: string) {
  if (!valida(zona)) return;
  elegida = zona;
  try { localStorage.setItem(CLAVE_ZONA, zona); } catch { /* sin almacenamiento: solo por esta visita */ }
  avisos.forEach(a => a());
}

export const zonaLegible = (zona: string) => zona.replace(/_/g, ' ');

// La fecha de hoy en una zona, como "2026-10-16" ("sv" la escribe así).
export const hoyEn = (zona: string = ZONA_BASE) => new Date().toLocaleDateString('sv', { timeZone: zona });
