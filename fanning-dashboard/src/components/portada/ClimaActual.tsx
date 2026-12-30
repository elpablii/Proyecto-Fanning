"use client";

import { decimales } from '@/lib/formato';
import { tr } from '@/lib/idioma';
import { createElement, useRef, useState } from 'react';
import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, Eye, Gauge, Loader2,
  MapPin, Moon, RefreshCw, Sun, Sunrise, Sunset, Umbrella, Wind, X, type LucideIcon,
} from 'lucide-react';
import { descripcionClima, nivelUv, pedirClima, rumbo, UbicacionDenegada, type Clima } from '@/lib/clima';

// El clima de donde está quien mira la página. No se pide nada hasta que toca el botón: ahí el
// navegador pregunta si puede usar la ubicación. No se guarda en ninguna parte.

function iconoDe({ codigo, esDeDia }: Clima): LucideIcon {
  if (codigo <= 1) return esDeDia ? Sun : Moon;
  if (codigo === 2) return esDeDia ? CloudSun : Cloud;
  if (codigo === 3) return Cloud;
  if (codigo <= 48) return CloudFog;
  if (codigo <= 57) return CloudDrizzle;
  if (codigo <= 67 || (codigo >= 80 && codigo <= 82)) return CloudRain;
  if (codigo <= 86) return CloudSnow;
  return CloudLightning;
}

function IconoClima({ clima, tamano }: { clima: Clima | null; tamano: number }) {
  return createElement(clima ? iconoDe(clima) : CloudSun, { size: tamano, className: 'text-sky-300 shrink-0', 'aria-hidden': true });
}

const grados = (n: number) => `${Math.round(n)}°`;
const decimal = (n: number) => decimales(n.toFixed(1));

function metricas(c: Clima): [LucideIcon, string, string][] {
  return [
    [Droplets, tr('Humedad'), `${Math.round(c.humedad)}%`],
    [Wind, tr('Viento'), `${Math.round(c.viento)} km/h ${rumbo(c.direccionViento)}`],
    [Wind, tr('Ráfagas'), `${Math.round(c.rafagas)} km/h`],
    [CloudRain, tr('Precipitación'), `${decimal(c.lluvia)} mm`],
    [Umbrella, tr('Prob. de lluvia hoy'), c.probabilidadLluvia === null ? '—' : `${c.probabilidadLluvia}%`],
    [Sun, tr('Índice UV máximo'), c.uv === null ? '—' : `${Math.round(c.uv)} (${nivelUv(c.uv)})`],
    [Cloud, tr('Nubosidad'), `${Math.round(c.nubes)}%`],
    [Gauge, tr('Presión'), `${Math.round(c.presion)} hPa`],
    [Eye, tr('Visibilidad'), c.visibilidad === null ? '—' : `${Math.round(c.visibilidad)} km`],
    [Sunrise, tr('Amanecer'), c.amanecer],
    [Sunset, tr('Atardecer'), c.atardecer],
  ];
}

export default function ClimaActual({ className = '' }: { className?: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [clima, setClima] = useState<Clima | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = async () => {
    if (cargando) return;
    setCargando(true);
    setError(null);
    try {
      setClima(await pedirClima());
    } catch (e) {
      setError(e instanceof UbicacionDenegada
        ? tr('El navegador no tiene permiso para usar tu ubicación. Actívalo en el candado junto a la dirección de la página y vuelve a intentarlo.')
        : tr('No se pudo consultar el clima. Revisa tu conexión y vuelve a intentarlo.'));
    } finally {
      setCargando(false);
    }
  };

  const abrir = () => {
    dialogo.current?.showModal();
    if (!clima) cargar();
  };

  return (
    <>
      <button type="button" onClick={abrir} aria-haspopup="dialog"
        className={`inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-gray-950/85 hover:bg-gray-900 px-4 py-2.5 shadow-lg text-left transition ${className}`}>
        <IconoClima clima={clima} tamano={18} />
        <span className="flex flex-col leading-tight min-w-0">
          <span className="text-sm font-bold text-gray-100">
            {clima ? `${grados(clima.temperatura)}C · ${descripcionClima(clima.codigo)}` : tr('Ver el clima')}
          </span>
          <span className="text-xs text-gray-400 truncate">
            {clima ? [clima.ciudad, clima.pais].filter(Boolean).join(', ') : tr('Donde estás ahora')}
          </span>
        </span>
      </button>

      {/* Tocar fuera del cuadro lo cierra: el clic en el fondo llega al propio <dialog> */}
      <dialog ref={dialogo} aria-label={tr("El clima donde estás")} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] max-h-[90dvh] overflow-y-auto rounded-3xl border border-white/10 bg-gray-900 text-gray-100 shadow-2xl backdrop:bg-black/70">
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-xl font-bold text-white">
                <MapPin size={18} className="text-sky-300 shrink-0" aria-hidden />
                <span className="break-words">{clima?.ciudad ?? tr('El clima donde estás')}</span>
              </h2>
              {clima && (
                <p className="mt-0.5 text-sm text-gray-400">
                  {[clima.region !== clima.ciudad && clima.region, clima.pais].filter(Boolean).join(', ')}
                </p>
              )}
            </div>
            <div className="flex gap-1 shrink-0">
              <button type="button" onClick={cargar} disabled={cargando} aria-label={tr("Actualizar el clima")} title={tr("Actualizar")}
                className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition disabled:opacity-50">
                <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} />
              </button>
              <button type="button" onClick={() => dialogo.current?.close()} aria-label={tr("Cerrar")} title={tr("Cerrar")}
                className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition">
                <X size={16} />
              </button>
            </div>
          </div>

          <div aria-live="polite">
            {error && <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
            {cargando && !clima && (
              <p className="mt-6 mb-2 flex items-center gap-2 text-sm text-gray-300">
                <Loader2 size={16} className="animate-spin" aria-hidden />{tr(' Buscando tu ubicación y el clima…')}
              </p>
            )}
            {clima && (
              <>
                <div className="mt-5 flex items-center gap-4">
                  <IconoClima clima={clima} tamano={56} />
                  <div>
                    <p className="text-5xl font-black tabular-nums text-white">{decimal(clima.temperatura)} °C</p>
                    <p className="text-gray-300">{descripcionClima(clima.codigo)}{tr(' · sensación de ')}{grados(clima.sensacion)}</p>
                    <p className="text-sm text-gray-400">{tr('Máxima ')}{grados(clima.maxima)}{tr(' · mínima ')}{grados(clima.minima)}</p>
                  </div>
                </div>
                <dl className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {metricas(clima).map(([IconoMetrica, nombre, valor]) => (
                    <div key={nombre} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                      <dt className="flex items-center gap-1.5 text-xs text-gray-400"><IconoMetrica size={12} aria-hidden /> {nombre}</dt>
                      <dd className="font-bold text-gray-100">{valor}</dd>
                    </div>
                  ))}
                </dl>
                {clima.aproximada && (
                  <p className="mt-4 text-xs text-amber-300">{tr('Ubicación aproximada, según tu conexión a internet: el dispositivo no entregó la suya.')}</p>
                )}
                <p className="mt-4 text-xs text-gray-500">
                  {tr('Medido a las ')}{clima.hora}{tr(' · Datos de')}{' '}
                  <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline hover:text-gray-300">Open-Meteo</a> y{' '}
                  <a href="https://www.bigdatacloud.com/" target="_blank" rel="noreferrer" className="underline hover:text-gray-300">BigDataCloud</a>
                </p>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
