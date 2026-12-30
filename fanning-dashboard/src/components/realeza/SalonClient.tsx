"use client";

import { tr } from '@/lib/idioma';
import Link from 'next/link';
import { ArrowLeft, Crown, Drama, Heart, Sparkles, Stars } from 'lucide-react';
import { miles } from '@/lib/formato';
import { agrupar, type IdGrupo } from '@/lib/realeza';
import CartaReal, { type ArtistaSalon } from '@/components/realeza/CartaReal';
import { useHoy } from '@/components/realeza/Cumpleanos';
import PodioReal, { type FilaPodio } from '@/components/realeza/PodioReal';
import Particulas from '@/components/realeza/Particulas';
import FondoAnimado from '@/components/ui/FondoAnimado';

export type { ArtistaSalon };

// Cómo se ve cada grupo en el salón: los rangos superiores van arriba, en cartas grandes.
const ESTILO: Record<IdGrupo, { texto: string; titulo: string; grilla: string; grande: boolean }> = {
  supremos: {
    get texto() { return tr('Los cuatro pilares del trono. Donde aparecen ellos, el proyecto se detiene a mirar.'); },
    titulo: 'from-amber-100 via-amber-300 to-yellow-600',
    grilla: 'grid-cols-2 md:grid-cols-3 max-w-3xl',
    grande: true,
  },
  platonicos: {
    get texto() { return tr('Las reinas del corazón. Dakota y Elle Fanning, además, le dan su nombre al proyecto.'); },
    titulo: 'from-pink-200 via-rose-400 to-fuchsia-500',
    grilla: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5',
    grande: true,
  },
  reinas: {
    get texto() { return tr('Las damas de la corte: actrices, cantantes y deportistas que le prestan su voz y su inglés al proyecto.'); },
    titulo: 'from-rose-100 via-pink-300 to-fuchsia-300',
    grilla: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6',
    grande: false,
  },
  reyes: {
    get texto() { return tr('Los caballeros de la corte: cada uno dejó frases, acentos y palabras que el proyecto no olvida.'); },
    titulo: 'from-amber-100 via-amber-300 to-sky-300',
    grilla: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6',
    grande: false,
  },
};

export default function SalonClient({ artistas, podio, titulosConRealeza, palabrasConRealeza, hoy }: {
  artistas: ArtistaSalon[];
  podio: FilaPodio[];
  titulosConRealeza: number;
  palabrasConRealeza: number;
  hoy: string;
}) {
  const grupos = agrupar(artistas);
  const hoyNavegador = useHoy(hoy);

  return (
    <div className="min-h-screen text-gray-100 font-real">
      <FondoAnimado paleta="salon" />
      <Particulas />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-10">
        <Link transitionTypes={['atras']} href="/" className="inline-flex items-center text-gray-400 hover:text-white transition mb-6 text-sm font-medium">
          <ArrowLeft size={16} className="mr-2" />{tr(' Volver al inicio')}
        </Link>

        <header className="text-center mb-12 md:mb-16 animate-fade-in">
          <Crown size={40} className="mx-auto text-amber-300 drop-shadow-[0_0_18px_rgba(251,191,36,0.6)] mb-3" />
          <h1 className="font-real text-4xl md:text-6xl font-bold bg-linear-to-r from-amber-200 via-pink-300 to-amber-200 bg-clip-text text-transparent brillo-titulo">
            {tr('El Salón del Trono')}
          </h1>
          <p className="text-gray-400 mt-4 max-w-2xl mx-auto md:text-lg">
            {tr('Ellas y ellos son la razón por la que este proyecto se disfruta tanto. Pasa el mouse sobre una carta para verla brillar y tócala para darla vuelta: atrás está todo lo que te enseñó.')}
          </p>
          <dl className="mt-8 flex flex-wrap justify-center gap-3 sm:gap-4">
            {[
              [tr('Miembros'), miles(artistas.length), 'text-amber-300'],
              [tr('Títulos con la Realeza'), miles(titulosConRealeza), 'text-pink-300'],
              [tr('Palabras en esos títulos'), miles(palabrasConRealeza), 'text-purple-300'],
            ].map(([etiqueta, valor, color]) => (
              <div key={etiqueta} className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 min-w-36">
                <dd className={`text-2xl font-extrabold ${color}`}>{valor}</dd>
                <dt className="text-xs text-gray-400">{etiqueta}</dt>
              </div>
            ))}
          </dl>
          <Link href="/realeza/constelacion"
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-indigo-300/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-200 px-4 py-2 text-sm font-medium transition">
            <Stars size={16} aria-hidden />{tr(' Ver la Constelación Real')}
          </Link>
          <Link href="/realeza/casa-fanning"
            className="mt-6 ml-3 inline-flex items-center gap-2 rounded-full border border-pink-300/30 bg-pink-500/10 hover:bg-pink-500/20 text-pink-200 px-4 py-2 text-sm font-medium transition">
            <Heart size={16} aria-hidden />{tr(' La Casa Fanning')}
          </Link>
          <Link href="/realeza/personajes"
            className="mt-6 ml-3 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 px-4 py-2 text-sm font-medium transition">
            <Drama size={16} aria-hidden />{tr(' Galería de Personajes')}
          </Link>
        </header>

        <PodioReal filas={podio} />

        <div className="space-y-16">
          {grupos.map(g => {
            const estilo = ESTILO[g.id];
            const Icono = g.id === 'platonicos' ? Heart : g.id === 'supremos' ? Crown : Sparkles;
            return (
              <section key={g.id} aria-labelledby={`grupo-${g.id}`}>
                <header className="mb-8 text-center">
                  <Ornamento color={g.id === 'platonicos' || g.id === 'reinas' ? 'rosa' : 'oro'} />
                  <h2 id={`grupo-${g.id}`} className={`font-real text-2xl md:text-3xl font-bold tracking-wide inline-flex items-center gap-2 bg-linear-to-r ${estilo.titulo} bg-clip-text text-transparent`}>
                    <Icono size={22} className={g.id === 'platonicos' || g.id === 'reinas' ? 'text-pink-300' : 'text-amber-300'}
                      fill={g.id === 'platonicos' ? 'currentColor' : 'none'} aria-hidden />
                    {g.nombre}
                  </h2>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.3em] text-gray-500">
                    {g.miembros.length} {g.miembros.length === 1 ? tr('miembro') : tr('miembros')}
                  </p>
                  {(estilo.texto || g.descripcion) && (
                    <p className="font-real italic text-gray-400 text-sm md:text-base mt-2 max-w-xl mx-auto">{estilo.texto || g.descripcion}</p>
                  )}
                </header>
                <div className={`grid gap-4 sm:gap-6 ${estilo.grilla} mx-auto`}>
                  {g.miembros.map(a => <CartaReal key={a.nombre} artista={a} hoy={hoyNavegador} grande={estilo.grande} />)}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Filete de adorno sobre el título de cada grupo: dos líneas que se desvanecen y un rombo al centro.
function Ornamento({ color }: { color: 'oro' | 'rosa' }) {
  const linea = color === 'oro' ? 'via-amber-300/60' : 'via-pink-300/60';
  const rombo = color === 'oro' ? 'border-amber-300/80 bg-amber-300/20' : 'border-pink-300/80 bg-pink-300/20';
  return (
    <div className="flex items-center justify-center gap-3 mb-3" aria-hidden>
      <span className={`h-px w-16 sm:w-28 bg-linear-to-r from-transparent ${linea} to-transparent`} />
      <span className={`size-2 rotate-45 border ${rombo}`} />
      <span className={`h-px w-16 sm:w-28 bg-linear-to-r from-transparent ${linea} to-transparent`} />
    </div>
  );
}
