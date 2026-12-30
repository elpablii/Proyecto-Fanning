import { idiomaActual, tr } from '@/lib/idioma';
// El clima de donde está quien mira la página (ver ClimaActual.tsx). Dos servicios gratuitos y sin clave:
// Open-Meteo (el clima) y BigDataCloud (el nombre de la ciudad y el país).

export interface Clima {
  ciudad: string;
  region: string;
  pais: string;
  aproximada: boolean;        // ubicación según la conexión, no según el dispositivo
  hora: string;               // de la medición, hora local del lugar: "19:45"
  esDeDia: boolean;
  codigo: number;             // código WMO
  temperatura: number;
  sensacion: number;
  maxima: number;
  minima: number;
  humedad: number;
  viento: number;
  rafagas: number;
  direccionViento: number;    // grados desde donde sopla
  lluvia: number;             // mm
  probabilidadLluvia: number | null;
  nubes: number;
  presion: number;
  visibilidad: number | null; // km
  uv: number | null;
  amanecer: string;
  atardecer: string;
}

interface RespuestaLugar {
  latitude: number;
  longitude: number;
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

interface RespuestaClima {
  current: {
    time: string; is_day: number; weather_code: number; temperature_2m: number; apparent_temperature: number;
    relative_humidity_2m: number; wind_speed_10m: number; wind_gusts_10m: number; wind_direction_10m: number;
    precipitation: number; cloud_cover: number; pressure_msl: number; visibility: number | null;
  };
  daily: {
    temperature_2m_max: number[]; temperature_2m_min: number[]; sunrise: string[]; sunset: string[];
    uv_index_max: (number | null)[]; precipitation_probability_max: (number | null)[];
  };
}

const ACTUAL = 'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,precipitation,'
  + 'cloud_cover,pressure_msl,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
const DIARIO = 'temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max';

async function pedir<T>(url: string): Promise<T> {
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000), referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json() as Promise<T>;
}

export class UbicacionDenegada extends Error {}

// La posición del dispositivo, redondeada a 2 decimales (~1 km): alcanza para el clima y no dice la
// dirección exacta. null si el dispositivo no la sabe.
function posicion(): Promise<{ lat: string; lon: string } | null> {
  return new Promise((listo, falla) => {
    if (!navigator.geolocation) return listo(null);
    navigator.geolocation.getCurrentPosition(
      p => listo({ lat: p.coords.latitude.toFixed(2), lon: p.coords.longitude.toFixed(2) }),
      e => (e.code === e.PERMISSION_DENIED ? falla(new UbicacionDenegada()) : listo(null)),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  });
}

const horaDe = (iso: string) => iso.slice(11, 16);

export async function pedirClima(): Promise<Clima> {
  const p = await posicion();
  // Sin coordenadas, BigDataCloud ubica por la conexión a internet (aproximado).
  const lugarPedido = pedir<RespuestaLugar>('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=' + idiomaActual()
    + (p ? `&latitude=${p.lat}&longitude=${p.lon}` : ''));
  // Con coordenadas, si falla el nombre del lugar igual se muestra el clima.
  const lugarSeguro: Promise<RespuestaLugar | null> = p ? lugarPedido.catch(() => null) : lugarPedido;
  let lat = p?.lat, lon = p?.lon;
  if (!p) {
    const l = await lugarPedido;
    lat = l.latitude.toFixed(2);
    lon = l.longitude.toFixed(2);
  }
  const [lugar, { current: c, daily: d }] = await Promise.all([
    lugarSeguro,
    pedir<RespuestaClima>(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&current=${ACTUAL}&daily=${DIARIO}&timezone=auto&forecast_days=1`),
  ]);
  return {
    ciudad: lugar?.city || lugar?.locality || tr('Tu ubicación'),
    region: lugar?.principalSubdivision ?? '',
    pais: lugar?.countryName ?? '',
    aproximada: !p,
    hora: horaDe(c.time),
    esDeDia: c.is_day === 1,
    codigo: c.weather_code,
    temperatura: c.temperature_2m,
    sensacion: c.apparent_temperature,
    maxima: d.temperature_2m_max[0],
    minima: d.temperature_2m_min[0],
    humedad: c.relative_humidity_2m,
    viento: c.wind_speed_10m,
    rafagas: c.wind_gusts_10m,
    direccionViento: c.wind_direction_10m,
    lluvia: c.precipitation,
    probabilidadLluvia: d.precipitation_probability_max[0],
    nubes: c.cloud_cover,
    presion: c.pressure_msl,
    visibilidad: c.visibility === null ? null : c.visibility / 1000,
    uv: d.uv_index_max[0],
    amanecer: horaDe(d.sunrise[0]),
    atardecer: horaDe(d.sunset[0]),
  };
}

// Códigos WMO que usa Open-Meteo.
export function descripcionClima(codigo: number): string {
  if (codigo === 0) return tr('Despejado');
  if (codigo === 1) return tr('Mayormente despejado');
  if (codigo === 2) return tr('Parcialmente nublado');
  if (codigo === 3) return tr('Nublado');
  if (codigo <= 48) return tr('Niebla');
  if (codigo <= 57) return tr('Llovizna');
  if (codigo <= 67) return tr('Lluvia');
  if (codigo <= 77) return tr('Nieve');
  if (codigo <= 82) return tr('Chubascos');
  if (codigo <= 86) return tr('Chubascos de nieve');
  return tr('Tormenta eléctrica');
}

const RUMBOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
export const rumbo = (grados: number) => tr(RUMBOS[Math.round(grados / 45) % 8]);

export function nivelUv(uv: number): string {
  const n = Math.round(uv);
  return n <= 2 ? tr('bajo') : n <= 5 ? tr('moderado') : n <= 7 ? tr('alto') : n <= 10 ? tr('muy alto') : tr('extremo');
}
