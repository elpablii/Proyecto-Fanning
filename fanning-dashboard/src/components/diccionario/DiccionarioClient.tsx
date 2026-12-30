"use client";

import dynamic from 'next/dynamic';
import { tr, trp } from '@/lib/idioma';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, CalendarDays, Crown, Layers, Repeat, Search, Shuffle, Sparkles, X } from 'lucide-react';
import { miles } from '@/lib/formato';
import { tmdb } from '@/lib/tmdb';
import { hrefArtista, hrefTitulo, type Artista } from '@/lib/realeza';
import type { Diccionario, PalabraDiccionario } from '@/lib/data';
import { hrefPalabra } from '@/lib/diccionario';
import { cargarEntradas, entradasListas, plano, type Entrada, type EntradaVisible } from '@/lib/diccionarioCliente';
import { COLOR_GRUPO, ETIQUETAS, GRUPOS_ETIQUETA, OTRO_IDIOMA, etiqueta, tieneEtiqueta, type GrupoEtiqueta } from '@/lib/etiquetas';
import FondoAnimado from '@/components/ui/FondoAnimado';

// Se descarga al abrirse: no hace falta para ver la página.
const FlashcardViewer = dynamic(() => import('@/components/ui/FlashcardViewer'));

export interface TituloDiccionario {
  title: string;
  type: 'movie' | 'series';
  poster: string | null;
  realeza: string[];
}

type ArtistaDiccionario = Pick<Artista, 'nombre' | 'foto' | 'tipo' | 'rango'>;
type Orden = 'az' | 'repetidas' | 'recientes' | 'antiguas';

const ORDENES: Record<Orden, string> = {
  get az() { return tr('A–Z'); }, get repetidas() { return tr('Más repetidas'); }, get recientes() { return tr('Aprendidas hace poco'); }, get antiguas() { return tr('Las primeras que aprendí'); },
};

const POR_PAGINA = 60;
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// "2024-07-15" -> "15/07/2024"
const fechaCorta = (iso: string) => iso.split('-').reverse().join('/');

// Las opciones del filtro "Tipo": las etiquetas por grupo, y todos los idiomas juntos en "Otro idioma".
const opcionesTipo = () => (Object.keys(GRUPOS_ETIQUETA) as GrupoEtiqueta[]).map(g => ({
  grupo: GRUPOS_ETIQUETA[g],
  opciones: [
    ...Object.entries(ETIQUETAS).filter(([, e]) => e.grupo === g).map(([clave, e]) => [clave, e.nombre]),
    ...(g === 'idioma' ? [['idioma', OTRO_IDIOMA.nombre]] : []),
  ] as [string, string][],
}));

function Tarjeta({ p, slug, titulos, artistas, tandas, onEtiqueta, destacada = false }: {
  p: PalabraDiccionario;
  slug: string;
  titulos: TituloDiccionario[];
  artistas: Map<string, ArtistaDiccionario>;
  tandas: Diccionario['tandas'];
  onEtiqueta: (clave: string) => void;
  destacada?: boolean;
}) {
  const [palabra, traduccion, veces, indices, tanda, otras, etiquetas, contexto] = p;
  const [abierta, setAbierta] = useState(false);
  const enTitulos = indices.map(i => titulos[i]);
  const visibles = abierta ? enTitulos : enTitulos.slice(0, 3);
  // Quiénes de la Realeza están en esos títulos (no se sabe quién dijo la palabra: solo que estaban ahí).
  const realeza = [...new Set(enTitulos.flatMap(t => t.realeza))].map(n => artistas.get(n)).filter(a => a?.foto) as ArtistaDiccionario[];
  const cuando = tanda !== null ? tandas[tanda] : null;
  return (
    <article className={`rounded-2xl border p-4 flex flex-col gap-3 transition ${destacada
      ? 'border-emerald-400/40 bg-emerald-500/10 shadow-lg shadow-emerald-900/30'
      : 'border-white/10 bg-gray-900/60 hover:border-white/25'}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={`font-extrabold text-white leading-tight break-words ${destacada ? 'text-2xl' : 'text-lg'}`}>
            <Link href={hrefPalabra(slug)} className="hover:text-emerald-200 hover:underline decoration-emerald-400/50 underline-offset-4">{palabra}</Link>
          </h3>
          <p className="text-gray-300 mt-0.5 break-words">{traduccion}</p>
          {(etiquetas?.length || contexto) && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {etiquetas?.map(e => {
                const et = etiqueta(e);
                return (
                  <button key={e} onClick={() => onEtiqueta(e.startsWith('idioma-') ? 'idioma' : e)} title={et.definicion}
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold hover:brightness-125 transition ${COLOR_GRUPO[et.grupo]}`}>
                    {et.nombre}
                  </button>
                );
              })}
              {contexto && <span className="text-xs text-gray-400 italic">({contexto})</span>}
            </div>
          )}
        </div>
        {veces > 1 && (
          <span title={trp`Anotada ${veces} veces`} className="shrink-0 inline-flex items-center gap-1 rounded-full bg-purple-500/15 border border-purple-400/30 text-purple-200 text-xs font-bold px-2 py-0.5">
            <Repeat size={12} aria-hidden /> ×{veces}
          </span>
        )}
      </header>

      <p className="text-xs text-gray-400 flex items-center gap-1.5">
        <CalendarDays size={13} className="text-emerald-400 shrink-0" aria-hidden />
        {cuando
          ? <>{tr('Aprendida en la ')}<span className="text-gray-200 font-semibold">{trp`${tanda}° Tanda`}</span> · {fechaCorta(cuando[0])}</>
          : tr('Todavía sin tanda')}
      </p>

      <ul className="flex flex-wrap gap-1.5">
        {visibles.map(t => (
          <li key={`${t.type}:${t.title}`}>
            <Link href={hrefTitulo(t)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 pl-0.5 pr-2 py-0.5 text-xs text-gray-200 transition max-w-[14rem]">
              {t.poster
                ? <img src={tmdb(t.poster, 'w92')} alt="" loading="lazy" className="w-4 h-6 rounded-sm object-cover shrink-0" />
                : <span className="w-4 h-6 rounded-sm bg-gray-700 shrink-0" />}
              <span className="truncate">{t.title}</span>
            </Link>
          </li>
        ))}
        {enTitulos.length > 3 && (
          <li>
            <button onClick={() => setAbierta(a => !a)} className="rounded-lg px-2 py-1 text-xs font-semibold text-emerald-300 hover:bg-white/5 transition">
              {abierta ? tr('Ver menos') : trp`+${enTitulos.length - 3} más`}
            </button>
          </li>
        )}
      </ul>

      {(realeza.length > 0 || otras) && (
        <footer className="flex flex-wrap items-center justify-between gap-2 mt-auto pt-1">
          {realeza.length > 0 && (
            <div className="flex items-center -space-x-2" aria-label={trp`Con ${realeza.map(a => a.nombre).join(', ')}`}>
              {realeza.slice(0, 5).map(a => (
                <Link key={a.nombre} href={hrefArtista(a.nombre)} title={a.nombre}
                  className={`relative rounded-full ring-2 ring-gray-900 hover:z-10 hover:scale-110 transition ${a.tipo === 'rey' ? 'outline outline-1 outline-amber-300/70' : 'outline outline-1 outline-pink-300/70'}`}>
                  <img src={tmdb(a.foto!, 'w92')} alt={a.nombre} loading="lazy" className="w-7 h-7 rounded-full object-cover object-top" />
                </Link>
              ))}
              {realeza.length > 5 && <span className="pl-3 text-[11px] text-gray-400">+{realeza.length - 5}</span>}
            </div>
          )}
          {otras && (
            <details className="text-xs text-gray-400 group/otras ml-auto">
              <summary className="cursor-pointer select-none hover:text-gray-200 list-none">
                {tr('Otras formas (')}{otras.length})
              </summary>
              <ul className="mt-2 space-y-1 text-gray-300">
                {otras.map(o => <li key={o}>{o}</li>)}
              </ul>
            </details>
          )}
        </footer>
      )}
    </article>
  );
}

export default function DiccionarioClient({ titulos, artistas, primeras, tandas, porTipo, distintas, anotaciones, repetidas }: {
  titulos: TituloDiccionario[];
  artistas: ArtistaDiccionario[];
  primeras: EntradaVisible[];                // las que vienen con la página
  tandas: Diccionario['tandas'];
  porTipo: Record<string, number>;           // cuántas palabras tiene cada tipo
  distintas: number;
  anotaciones: number;
  repetidas: number;
}) {
  const [entradas, setEntradas] = useState<Entrada[] | null>(entradasListas);
  const [fallo, setFallo] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [letra, setLetra] = useState<string | null>(null);
  const [orden, setOrden] = useState<Orden>('az');
  const [ciclo, setCiclo] = useState('');
  const [artista, setArtista] = useState('');
  const [tipo, setTipo] = useState('');
  // Cuántas se muestran, ligado a los filtros con que se pidió: al cambiar un filtro se vuelve a la primera página.
  const [pagina, setPagina] = useState({ firma: '', cantidad: POR_PAGINA });
  const [sorpresa, setSorpresa] = useState<EntradaVisible | null>(null);
  const [tarjetas, setTarjetas] = useState<{ word: string; translation: string }[] | null>(null);
  const termino = useDeferredValue(busqueda);

  // La lista completa se pide al tocar el buscador o un filtro, para que ya venga en camino al usarlo
  // (y, por si acaso, al haber un filtro puesto: ver el efecto de más abajo).
  const pedir = useCallback(() => {
    if (entradasListas()) return;
    cargarEntradas().then(lista => { setEntradas(lista); setFallo(false); }, () => setFallo(true));
  }, []);

  const porNombre = useMemo(() => new Map(artistas.map(a => [a.nombre, a])), [artistas]);
  // El glosario de la Constitución enlaza aquí con ?etiqueta=verbo: se aplica al abrir.
  useEffect(() => {
    const desdeUrl = new URLSearchParams(window.location.search).get('etiqueta');
    if (desdeUrl) setTipo(desdeUrl); // eslint-disable-line react-hooks/set-state-in-effect -- la URL solo existe en el navegador
  }, []);

  const ciclos = useMemo(() => [...new Set(Object.values(tandas).map(([, c]) => c))].sort(), [tandas]);

  const filtradas = useMemo(() => {
    if (!entradas) return null;
    const q = plano(termino.trim());
    const deArtista = artista ? new Set(titulos.flatMap((t, i) => (t.realeza.includes(artista) ? [i] : []))) : null;
    const lista = entradas.filter(e =>
      (!q || e.texto.includes(q))
      && (!letra || e.letra === letra)
      && (!ciclo || (e.p[4] !== null && tandas[e.p[4]]?.[1] === ciclo))
      && (!tipo || tieneEtiqueta(e.p[6], tipo))
      && (!deArtista || e.p[3].some(i => deArtista.has(i))));
    // Sin tanda va al final en los dos órdenes por tanda.
    const t = (e: Entrada, sin: number) => e.p[4] ?? sin;
    if (orden === 'repetidas') lista.sort((a, b) => b.p[2] - a.p[2]);
    else if (orden === 'recientes') lista.sort((a, b) => t(b, -1) - t(a, -1));
    else if (orden === 'antiguas') lista.sort((a, b) => t(a, Infinity) - t(b, Infinity));
    // Al buscar, primero las palabras que empiezan con lo buscado.
    if (q && orden === 'az') lista.sort((a, b) => Number(!plano(a.p[0]).startsWith(q)) - Number(!plano(b.p[0]).startsWith(q)));
    return lista;
  }, [entradas, termino, letra, ciclo, artista, tipo, orden, titulos, tandas]);

  const firma = [termino, letra, ciclo, artista, tipo, orden].join('|');
  const mostradas = pagina.firma === firma ? pagina.cantidad : POR_PAGINA;

  const hayFiltros = !!(busqueda || letra || ciclo || artista || tipo || orden !== 'az');
  // Sin la lista completa y sin filtros se ven las primeras; con filtros hay que esperarla.
  const visibles: EntradaVisible[] | null = filtradas?.slice(0, mostradas) ?? (hayFiltros ? null : primeras);
  const cuantas = filtradas?.length ?? distintas;
  useEffect(() => { if (hayFiltros) pedir(); }, [hayFiltros, pedir]);
  // Se pidió ver más y la lista completa todavía no llega.
  const esperando = !entradas && !fallo && pagina.firma === firma;
  const limpiar = () => { setBusqueda(''); setLetra(null); setCiclo(''); setArtista(''); setTipo(''); setOrden('az'); };
  const porEtiqueta = (clave: string) => { setTipo(clave); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  // Estos dos necesitan la lista completa: si todavía no está, la esperan.
  const conLista = async (hacer: (lista: Entrada[]) => void) => {
    const lista = filtradas?.length ? filtradas : await cargarEntradas().catch(() => null);
    if (!lista) { setFallo(true); return; }
    setEntradas(entradasListas());
    hacer(lista);
  };
  const alAzar = () => conLista(lista => setSorpresa(lista[Math.floor(Math.random() * lista.length)]));
  const repasar = () => conLista(lista => setTarjetas(lista.map(e => ({ word: e.p[0], translation: e.p[1] }))));

  const CONTROL = 'rounded-xl bg-gray-900/80 border border-white/10 px-3 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-emerald-400/60';

  return (
    <div className="min-h-screen text-gray-100 font-sans">
      <FondoAnimado paleta="diccionario" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-10">
        <Link transitionTypes={['atras']} href="/" className="inline-flex items-center text-gray-400 hover:text-white transition mb-6 text-sm font-medium">
          <ArrowLeft size={16} className="mr-2" />{tr(' Volver al inicio')}
        </Link>

        <header className="text-center mb-10 animate-fade-in">
          <BookOpen size={38} className="mx-auto text-emerald-300 mb-3" aria-hidden />
          <h1 className="text-4xl md:text-6xl font-black tracking-tight bg-linear-to-r from-emerald-200 via-teal-300 to-purple-300 bg-clip-text text-transparent brillo-titulo pb-1">
            {tr('Diccionario Fanning')}
          </h1>
          <p className="text-gray-400 mt-4 max-w-2xl mx-auto md:text-lg">
            {tr('Todas las palabras y frases que no se entendieron y quedaron anotadas, en un solo lugar: su traducción, en qué títulos aparecieron y en qué tanda se aprendieron por primera vez.')}
          </p>
          <dl className="mt-8 flex flex-wrap justify-center gap-3 sm:gap-4">
            {[
              [tr('Palabras distintas'), miles(distintas), 'text-emerald-300'],
              [tr('Veces anotadas'), miles(anotaciones), 'text-purple-300'],
              [tr('Anotadas más de una vez'), miles(repetidas), 'text-pink-300'],
            ].map(([etiqueta, valor, color]) => (
              <div key={etiqueta} className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 min-w-36">
                <dd className={`text-2xl font-extrabold ${color}`}>{valor}</dd>
                <dt className="text-xs text-gray-400">{etiqueta}</dt>
              </div>
            ))}
          </dl>
          <p className="text-xs text-gray-500 mt-3 max-w-xl mx-auto">
            {tr('Una misma palabra con un significado parecido cuenta una sola vez, como en «Palabras más repetidas» del inicio.')}
          </p>
        </header>

        {/* Controles */}
        <div onFocusCapture={pedir} onPointerDownCapture={pedir} className="sticky top-0 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 bg-[color-mix(in_oklab,var(--background)_85%,transparent)] backdrop-blur-md">
          <div className="flex flex-col lg:flex-row gap-3">
            <label className="relative flex-1">
              <span className="sr-only">{tr('Buscar una palabra o su traducción')}</span>
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden />
              <input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)}
                placeholder={tr("Buscar en inglés o en español…")} className={`${CONTROL} w-full pl-10`} />
            </label>
            <div className="grid grid-cols-2 lg:flex gap-3">
              <select value={orden} onChange={e => setOrden(e.target.value as Orden)} className={CONTROL} aria-label={tr("Ordenar")}>
                {Object.entries(ORDENES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
              <select value={ciclo} onChange={e => setCiclo(e.target.value)} className={CONTROL} aria-label={tr("Ciclo")}>
                <option value="">{tr('Todos los ciclos')}</option>
                {ciclos.map(c => <option key={c} value={c}>{tr('Ciclo ')}{c}</option>)}
              </select>
              <select value={tipo} onChange={e => setTipo(e.target.value)} className={CONTROL} aria-label={tr("Tipo")}>
                <option value="">{tr('Todos los tipos')}</option>
                {opcionesTipo().map(g => (
                  <optgroup key={g.grupo} label={g.grupo}>
                    {g.opciones.filter(([clave]) => porTipo[clave] || clave === tipo).map(([clave, nombre]) => (
                      <option key={clave} value={clave}>{nombre} ({miles(porTipo[clave] ?? 0)})</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <select value={artista} onChange={e => setArtista(e.target.value)} className={CONTROL} aria-label={tr("Realeza")}>
                <option value="">{tr('Toda la Realeza')}</option>
                {artistas.map(a => <option key={a.nombre} value={a.nombre}>{a.nombre}</option>)}
              </select>
            </div>
          </div>
          <nav aria-label={tr("Por letra")} className="mt-3 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {[...LETRAS, '#'].map(l => (
              <button key={l} onClick={() => setLetra(letra === l ? null : l)} aria-pressed={letra === l}
                className={`shrink-0 w-8 h-8 rounded-lg text-sm font-bold transition ${letra === l
                  ? 'bg-emerald-500 text-gray-950' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}>
                {l}
              </button>
            ))}
          </nav>
        </div>

        {!visibles ? (
          <div className="py-24 text-center text-gray-400" aria-live="polite">
            {fallo ? (
              <button onClick={() => { setFallo(false); pedir(); }} className="text-emerald-300 hover:underline">
                {tr('No se pudo cargar el diccionario · Reintentar')}
              </button>
            ) : (
              <span className="inline-flex items-center gap-2"><Sparkles size={18} className="animate-pulse text-emerald-300" />{tr(' Abriendo el diccionario…')}</span>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 my-5">
              <p className="text-sm text-gray-400" aria-live="polite">
                {miles(cuantas)} {cuantas === 1 ? tr('palabra') : tr('palabras')}
                {hayFiltros && (
                  <button onClick={limpiar} className="ml-3 inline-flex items-center gap-1 text-emerald-300 hover:underline">
                    <X size={14} />{tr(' Quitar filtros')}
                  </button>
                )}
              </p>
              <div className="flex gap-2">
                <button onClick={alAzar}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm font-semibold transition">
                  <Shuffle size={16} />{tr(' Palabra al azar')}
                </button>
                <button onClick={repasar} disabled={!cuantas}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-gray-950 px-4 py-2 text-sm font-bold transition disabled:opacity-50">
                  <Layers size={16} />{tr(' Repasar ')}{cuantas < distintas ? tr('estas') : tr('todas')}
                </button>
              </div>
            </div>

            {sorpresa && (
              <div className="mb-6 relative animate-fade-in">
                <p className="text-xs uppercase tracking-[0.25em] font-semibold text-emerald-300 mb-2 flex items-center gap-2">
                  <Crown size={14} aria-hidden />{tr(' Palabra sorpresa')}
                </p>
                <button onClick={() => setSorpresa(null)} aria-label={tr("Cerrar la palabra sorpresa")}
                  className="absolute top-0 right-0 p-1 text-gray-500 hover:text-white"><X size={16} /></button>
                <div className="max-w-xl">
                  <Tarjeta key={sorpresa.i} p={sorpresa.p} slug={sorpresa.slug} titulos={titulos} artistas={porNombre} tandas={tandas}
                    onEtiqueta={porEtiqueta} destacada />
                </div>
              </div>
            )}

            {visibles.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibles.map(e => (
                  <Tarjeta key={e.i} p={e.p} slug={e.slug} titulos={titulos} artistas={porNombre} tandas={tandas} onEtiqueta={porEtiqueta} />
                ))}
              </div>
            ) : (
              <p className="py-20 text-center text-gray-400">{tr('Ninguna palabra coincide. Prueba con otra búsqueda o quita algún filtro.')}</p>
            )}

            {visibles.length < cuantas && (
              <div className="text-center mt-8">
                <button disabled={esperando} onClick={() => { setFallo(false); pedir(); setPagina({ firma, cantidad: mostradas + POR_PAGINA * 2 }); }}
                  className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-6 py-3 font-semibold transition">
                  {fallo ? tr('No se pudo cargar el diccionario · Reintentar') : esperando ? tr('Abriendo el diccionario…') : <>{tr('Ver más (')}{miles(cuantas - visibles.length)}{tr(' restantes)')}</>}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {tarjetas && <FlashcardViewer key={tarjetas.length + (tarjetas[0]?.word ?? '')} cards={tarjetas} onClose={() => setTarjetas(null)} />}
    </div>
  );
}
