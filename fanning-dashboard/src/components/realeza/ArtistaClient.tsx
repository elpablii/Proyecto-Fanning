"use client";

import dynamic from 'next/dynamic';
import { tr, trp } from '@/lib/idioma';
import { useRef, useState, ViewTransition } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen, CalendarClock, Clock, Crown, Film, GraduationCap, Heart, Layers, MessageSquare, Quote, Sparkles, Tv, Users } from 'lucide-react';
import { duracion, miles, porcentaje } from '@/lib/formato';
import { tmdb } from '@/lib/tmdb';
import {
  cuandoLlega, grupoDe, hrefArtista, hrefTitulo, NOMBRE_RANGO, nombreProximo, PAPELES, slugArtista,
  type Artista, type Proximo, type EstadisticasArtista, type IdGrupo, type TituloArtista,
} from '@/lib/realeza';
import type { VocabItem } from '@/types/media';
import Cumpleanos, { useHoy } from '@/components/realeza/Cumpleanos';
import { MARCO, resumenPapeles } from '@/components/realeza/CartaReal';
import DatosPersonales from '@/components/realeza/DatosPersonales';
import CitaReal from '@/components/realeza/CitaReal';
import { transicionArtista, transicionPoster } from '@/lib/transiciones';
import FondoAnimado from '@/components/ui/FondoAnimado';

// Se descarga al abrirse: no hace falta para ver la página.
const FlashcardViewer = dynamic(() => import('@/components/ui/FlashcardViewer'));

export type TituloEnPagina = TituloArtista & { tandas: number[]; fecha: string | null };
export type Vecino = Pick<Artista, 'nombre' | 'foto' | 'tipo' | 'rango'>;
type ConexionEnPagina = Vecino & { titulos: string[] };

// Colores de cada grupo: oro para los Reyes Supremos, rosa para los Amores Platónicos.
const ACENTO: Record<IdGrupo, { texto: string; titulo: string; boton: string; anillo: string }> = {
  supremos: {
    texto: 'text-amber-300', titulo: 'from-amber-100 via-amber-300 to-yellow-600',
    boton: 'bg-amber-400 hover:bg-amber-300 text-gray-950 shadow-amber-900/50',
    anillo: 'border-amber-300',
  },
  platonicos: {
    texto: 'text-pink-300', titulo: 'from-pink-200 via-rose-400 to-fuchsia-500',
    boton: 'bg-pink-500 hover:bg-pink-400 text-white shadow-pink-900/50',
    anillo: 'border-pink-400',
  },
  reinas: {
    texto: 'text-pink-300', titulo: 'from-pink-200 to-purple-400',
    boton: 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-900/50',
    anillo: 'border-pink-300/60',
  },
  reyes: {
    texto: 'text-amber-300', titulo: 'from-amber-200 to-sky-400',
    boton: 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-900/50',
    anillo: 'border-amber-300/60',
  },
};

// [1] -> "Tanda 1"; [5, 6, 7] -> "Tandas 5–7"; [5, 9] -> "Tandas 5 y 9".
function textoTandas(numeros: number[]): string {
  if (!numeros.length) return tr('Aún sin tanda');
  const s = [...numeros].sort((a, b) => a - b);
  const ultima = s[s.length - 1];
  if (s.length === 1) return trp`Tanda ${s[0]}`;
  if (ultima - s[0] === s.length - 1) return trp`Tandas ${s[0]}–${ultima}`;
  if (s.length <= 3) return trp`Tandas ${s.slice(0, -1).join(', ')} y ${ultima}`;
  return trp`${s.length} tandas, desde la ${s[0]}`;
}

function Cifra({ icono: Icono, etiqueta, valor, nota, color }: {
  icono: typeof BookOpen; etiqueta: string; valor: string; nota?: string; color: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-gray-950/50 p-4">
      <Icono size={18} className={`${color} mb-2`} aria-hidden />
      <p className="text-2xl font-extrabold text-white leading-none">{valor}</p>
      <p className={`text-[11px] uppercase tracking-wider font-semibold mt-1.5 ${color}`}>{etiqueta}</p>
      {nota && <p className="text-[11px] text-gray-500 mt-0.5">{nota}</p>}
    </div>
  );
}

function Retrato({ a, tamano = 'w-14 h-14' }: { a: Vecino; tamano?: string }) {
  const grupo = grupoDe(a);
  return a.foto
    ? <img src={tmdb(a.foto, 'w185')} alt="" loading="lazy" className={`${tamano} rounded-full object-cover object-top border-2 bg-gray-800 ${ACENTO[grupo].anillo}`} />
    : <span className={`${tamano} rounded-full border-2 bg-gray-800 flex items-center justify-center ${ACENTO[grupo].anillo}`}><Crown size={18} className="text-gray-500" /></span>;
}

export default function ArtistaClient({
  artista, stats, tandas, primeraTanda, conexiones, totalVocabulario, anterior, siguiente, hoy, proximos,
}: {
  artista: Artista;
  stats: Omit<EstadisticasArtista, 'titulos'> & { titulos: TituloEnPagina[] };
  tandas: number;
  primeraTanda: number | null;
  conexiones: ConexionEnPagina[];
  totalVocabulario: number;
  proximos: Proximo[];
  anterior: Vecino | null;
  siguiente: Vecino | null;
  hoy: string;
}) {
  const hoyNavegador = useHoy(hoy);
  const grupo = grupoDe(artista);
  const acento = ACENTO[grupo];
  const superior = grupo === 'supremos' || grupo === 'platonicos';
  const Icono = grupo === 'platonicos' ? Heart : Crown;
  const slug = slugArtista(artista.nombre);

  // El vocabulario no viene con la página: se pide la primera vez que se estudia y queda guardado.
  const vocabulario = useRef<VocabItem[] | null>(null);
  const [tarjetas, setTarjetas] = useState<VocabItem[] | null>(null);
  const [estado, setEstado] = useState<'listo' | 'cargando' | 'fallo'>('listo');
  const estudiar = async () => {
    setEstado('cargando');
    try {
      if (!vocabulario.current) {
        const respuesta = await fetch(`/realeza/${slug}/vocabulario`);
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        vocabulario.current = await respuesta.json() as VocabItem[];
      }
      setTarjetas(vocabulario.current);
      setEstado('listo');
    } catch {
      setEstado('fallo');
    }
  };

  const hayTitulos = stats.titulos.length > 0;

  // Sus citas: primero la principal; "Otra cita" pasa a la siguiente.
  const citas = artista.citas ?? [];
  const [nCita, setNCita] = useState(0);
  const cita = citas[nCita % Math.max(citas.length, 1)];
  const fichaCita = cita && stats.titulos.find(x => x.title === cita.titulo);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-real relative overflow-x-hidden pb-20">
      {/* Fondo: su foto difuminada y la aurora de su grupo */}
      <div aria-hidden className="fixed inset-0 pointer-events-none">
        {artista.foto && (
          <img src={tmdb(artista.foto, 'w500')} alt="" className="w-full h-full object-cover object-top opacity-25 blur-3xl scale-110" />
        )}
        <div className="absolute inset-0 bg-linear-to-b from-gray-950/40 via-gray-950/80 to-gray-950" />
        <FondoAnimado paleta={grupo} fuerza={20} className="absolute inset-0" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-10">
        <nav className="flex flex-wrap items-center justify-between gap-3 mb-8 text-sm font-medium">
          <Link transitionTypes={['atras']} href={`/realeza#${slug}`} className="inline-flex items-center text-gray-400 hover:text-white transition">
            <ArrowLeft size={16} className="mr-2" />{tr(' Volver al Salón del Trono')}
          </Link>
          <Link href="/" className="text-gray-500 hover:text-white transition">{tr('Inicio')}</Link>
        </nav>

        {/* ---------- Portada ---------- */}
        <header className="flex flex-col md:flex-row gap-8 md:gap-12 items-center md:items-end mb-12 animate-fade-in">
          <div className={`group relative w-56 md:w-72 aspect-2/3 shrink-0 rounded-2xl ${MARCO[grupo]}`}>
            <div className="relative h-full rounded-[13px] overflow-hidden bg-gray-900">
              {artista.foto
                ? <ViewTransition name={transicionArtista(artista.nombre)} share="morph" default="none"><img src={tmdb(artista.foto, 'w500')} alt={artista.nombre} fetchPriority="high" className="absolute inset-0 w-full h-full object-cover object-top" /></ViewTransition>
                : <div className="absolute inset-0 flex items-center justify-center text-gray-600"><Icono size={64} /></div>}
              {superior && <div className="absolute inset-0 holo-real opacity-40 group-hover:opacity-80 transition-opacity duration-500" />}
            </div>
          </div>

          <div className="flex-1 text-center md:text-left pb-2">
            <p className={`inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/40 backdrop-blur-sm px-3 py-1 text-xs uppercase tracking-[0.25em] font-semibold ${acento.texto}`}>
              <Icono size={14} fill={grupo === 'platonicos' ? 'currentColor' : 'none'} aria-hidden /> {NOMBRE_RANGO[grupo]}
            </p>
            <h1 className={`mt-4 font-real text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] bg-linear-to-r ${acento.titulo} bg-clip-text text-transparent drop-shadow-lg brillo-titulo`}>
              {artista.nombre}
            </h1>
            <Cumpleanos artista={artista} hoy={hoyNavegador} className="justify-center md:justify-start mt-4 text-sm" />
            {hayTitulos ? (
              <>
                <p className="text-gray-300 mt-3 md:text-lg">{resumenPapeles(stats)}</p>
                {primeraTanda !== null && (
                  <p className="text-gray-400 mt-1 text-sm">
                    {tr('En el proyecto desde la ')}<span className="text-white font-semibold">{tr('Tanda ')}{primeraTanda}</span>
                    {tandas > 1 && <>{tr(' · presente en ')}<span className="text-white font-semibold">{tandas}{tr(' tandas')}</span></>}
                  </p>
                )}
                {totalVocabulario > 0 && (
                  <button onClick={estudiar} disabled={estado === 'cargando'}
                    className={`mt-6 inline-flex items-center gap-2 font-bold py-3 px-5 rounded-xl transition shadow-lg disabled:opacity-60 ${acento.boton}`}>
                    <Layers size={20} />
                    {estado === 'cargando' ? tr('Cargando…')
                      : estado === 'fallo' ? tr('No se pudo cargar · Reintentar')
                      : trp`Estudiar su vocabulario (${miles(totalVocabulario)} palabras)`}
                  </button>
                )}
              </>
            ) : (
              <p className="text-gray-400 italic mt-4">
                {proximos[0]
                  ? <>{tr('Todavía no aparece en el proyecto. Llega con ')}<span className="not-italic font-semibold text-white">{nombreProximo(proximos[0])}</span> ({cuandoLlega(proximos[0])}).</>
                  : tr('Todavía no aparece en ningún título del proyecto. ¡Su momento llegará!')}
              </p>
            )}
          </div>
        </header>

        {/* Las hermanas que le dan nombre al proyecto tienen su propia página juntas */}
        {(artista.nombre === 'Dakota Fanning' || artista.nombre === 'Elle Fanning') && (
          <Link href="/realeza/casa-fanning"
            className="mb-10 flex items-center justify-center gap-2 rounded-2xl border border-pink-300/30 bg-pink-500/10 hover:bg-pink-500/20 text-pink-200 px-4 py-3 text-sm font-semibold transition">
            <Heart size={16} fill="currentColor" aria-hidden />{tr(' Ver la Casa Fanning: ')}{artista.nombre === 'Dakota Fanning' ? tr('Dakota y su hermana Elle') : tr('Elle y su hermana Dakota')}{tr(', cara a cara')}
          </Link>
        )}

        <DatosPersonales artista={artista} hoy={hoyNavegador} color={acento.texto} />

        {cita && (
          <div className="mb-14 animate-fade-in">
            <CitaReal key={nCita} cita={cita} grande color={acento.texto} href={fichaCita ? hrefTitulo(fichaCita) : undefined} />
            {citas.length > 1 && (
              <button onClick={() => setNCita(n => n + 1)}
                className="mx-auto mt-4 flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] hover:bg-white/10 px-3 py-1.5 text-xs text-gray-300 transition">
                <Quote size={12} aria-hidden />{tr(' Otra cita ')}<span className="text-gray-500">({nCita % citas.length + 1}/{citas.length})</span>
              </button>
            )}
          </div>
        )}

        {hayTitulos && (
          <>
            {/* ---------- Cifras ---------- */}
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-14">
              <Cifra icono={Film} etiqueta={stats.titulos.length === 1 ? tr('Título') : tr('Títulos')} valor={miles(stats.titulos.length)} color="text-sky-300" />
              <Cifra icono={BookOpen} etiqueta={tr("Palabras")} valor={miles(stats.palabras)} color="text-pink-400" />
              <Cifra icono={MessageSquare} etiqueta={tr("Líneas")} valor={miles(stats.lineas)} color="text-emerald-400" />
              <Cifra icono={Sparkles} etiqueta={tr("Comprensión")} valor={porcentaje(stats.comprension, 1)} color="text-cyan-400" />
              <Cifra icono={GraduationCap} etiqueta={tr("Nivel MCER")} valor={stats.nivel ?? '—'} color="text-purple-400" />
              <Cifra icono={Clock} etiqueta={tr("En pantalla")} valor={duracion(stats.minutos)} color="text-amber-300" />
            </dl>

            {/* ---------- Filmografía ---------- */}
            <section aria-labelledby="filmografia" className="mb-14">
              <h2 id="filmografia" className="text-2xl md:text-3xl font-extrabold mb-6 flex items-center gap-2">
                <Film className={acento.texto} />{tr(' Su paso por el proyecto')}
              </h2>
              <ol className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                {stats.titulos.map(t => (
                  <li key={`${t.type}:${t.title}`}>
                    <Link href={hrefTitulo(t)} className="group block">
                      <div className="relative aspect-2/3 rounded-xl overflow-hidden border border-white/10 bg-gray-800 shadow-lg group-hover:border-white/40 transition">
                        {t.posterUrl
                          ? <ViewTransition name={transicionPoster(t.type, t.title)} share="morph" default="none"><img src={tmdb(t.posterUrl, 'w342')} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" /></ViewTransition>
                          : <span className="absolute inset-0 flex items-center justify-center text-gray-600"><Film size={32} /></span>}
                        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/10 to-transparent" />
                        <span className="absolute top-2 left-2 rounded-md bg-black/75 border border-white/10 px-1.5 py-0.5 text-[10px] font-bold text-gray-200">
                          {textoTandas(t.tandas)}
                        </span>
                        <div className="absolute bottom-0 inset-x-0 p-2.5">
                          <p className={`text-[10px] font-semibold ${acento.texto}`}>{t.papeles.map(p => PAPELES[p]).join(' · ')}</p>
                          <p className="text-[11px] text-gray-300">{miles(t.count)}{tr(' palabras')}</p>
                        </div>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-gray-200 leading-tight group-hover:text-white">{t.title}</p>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}

        {/* ---------- Próximamente: lo planificado donde participa ---------- */}
        {proximos.length > 0 && (
          <section aria-labelledby="proximamente" className="mb-14">
            <h2 id="proximamente" className="text-2xl md:text-3xl font-extrabold mb-2 flex items-center gap-2">
              <CalendarClock className={acento.texto} />{tr(' Próximamente')}
            </h2>
            <p className="text-gray-400 text-sm mb-6">
              {tr('Lo que viene según la planificación: con número de tanda si ya tiene una; si no, el año tentativo.')}
            </p>
            <ol className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 sm:gap-4">
              {proximos.map(p => (
                <li key={`${p.titulo}-${p.temporada ?? ''}`} className="group">
                  <div className="relative aspect-2/3 rounded-xl overflow-hidden border border-dashed border-white/20 bg-gray-900">
                    {p.poster
                      ? <img src={tmdb(p.poster, 'w185')} alt="" loading="lazy" className="w-full h-full object-cover opacity-75 grayscale-[35%] group-hover:opacity-100 group-hover:grayscale-0 transition" />
                      : <span className="absolute inset-0 flex items-center justify-center text-gray-600">{p.tipo === 'serie' ? <Tv size={24} /> : <Film size={24} />}</span>}
                    {p.temporada && (
                      <span className="absolute top-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-gray-200">T{p.temporada}</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-gray-200 leading-tight line-clamp-2">{p.titulo}</p>
                  <p className={`text-[11px] ${p.tandas.length ? acento.texto : 'text-gray-500'}`}>{cuandoLlega(p)}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* ---------- Conexiones ---------- */}
        {conexiones.length > 0 && (
          <section aria-labelledby="conexiones" className="mb-14">
            <h2 id="conexiones" className="text-2xl md:text-3xl font-extrabold mb-2 flex items-center gap-2">
              <Users className={acento.texto} />{tr(' Comparte pantalla con')}
            </h2>
            <p className="text-gray-400 text-sm mb-6">
              {tr('Otros miembros de la Realeza que aparecen en sus mismos títulos.')}{' '}
              <Link href="/realeza/constelacion" className="text-indigo-300 hover:underline">{tr('Ver toda la Constelación Real')}</Link>
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {conexiones.map(c => (
                <li key={c.nombre}>
                  <Link href={hrefArtista(c.nombre)}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-gray-950/50 hover:bg-gray-900/70 hover:border-white/25 p-3 transition">
                    <Retrato a={c} />
                    <span className="min-w-0">
                      <span className="block font-bold text-white truncate">{c.nombre}</span>
                      <span className="block text-xs text-gray-400 line-clamp-2" title={c.titulos.join(', ')}>
                        {c.titulos.length === 1 ? c.titulos[0] : trp`${c.titulos.length} títulos: ${c.titulos.join(', ')}`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ---------- Anterior y siguiente, en el orden del Salón ---------- */}
        {anterior && siguiente && (
          <nav aria-label={tr("Otros miembros de la Realeza")} className="flex flex-col sm:flex-row justify-between gap-3 pt-8 border-t border-white/10">
            {[anterior, siguiente].map((v, i) => (
              <Link key={i} href={hrefArtista(v.nombre)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 hover:bg-white/5 transition ${i === 1 ? 'sm:flex-row-reverse sm:text-right' : ''}`}>
                {i === 0 ? <ArrowLeft size={18} className="text-gray-500 shrink-0" /> : <ArrowRight size={18} className="text-gray-500 shrink-0" />}
                <Retrato a={v} tamano="w-11 h-11" />
                <span>
                  <span className="block text-[11px] uppercase tracking-wider text-gray-500">{i === 0 ? tr('Anterior') : tr('Siguiente')}</span>
                  <span className="block font-bold text-white">{v.nombre}</span>
                </span>
              </Link>
            ))}
          </nav>
        )}
      </div>

      {tarjetas && <FlashcardViewer cards={tarjetas} onClose={() => setTarjetas(null)} />}
    </div>
  );
}
