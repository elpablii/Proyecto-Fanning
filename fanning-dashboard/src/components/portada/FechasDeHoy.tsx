"use client";

import Link from 'next/link';
import { ArrowRight, Flag, Flower2, type LucideIcon } from 'lucide-react';
import { feriadoDe } from '@/lib/feriados';
import { festividadesDe, partidaEn, textoPartida } from '@/lib/festividades';
import { tr } from '@/lib/idioma';
import { hrefArtista, type Artista } from '@/lib/realeza';
import { tmdb } from '@/lib/tmdb';
import Confeti from '@/components/ui/Confeti';
import { fechaLarga, useHoy } from '@/components/realeza/Cumpleanos';

interface Fecha {
  titulo: string;
  nombre: string;
  detalle: string;
  icono: LucideIcon;
  clase: string;
  brillo: string;
  href: string;
  enlace: string;
  foto?: string | null;
  recuerdo?: boolean;      // en memoria de alguien: sin confeti
}

// Lo especial de hoy, sobre la Reina o Rey del día: el feriado en Chile, las festividades y el recuerdo
// de la Realeza que partió un día como hoy.
export default function FechasDeHoy({ artistas }: { artistas: Pick<Artista, 'nombre' | 'foto' | 'fallecimiento'>[] }) {
  // En el build no hay fecha: el HTML no debe anunciar los demás días lo del día en que se publicó.
  const hoy = useHoy('');
  if (!hoy) return null;
  const anio = Number(hoy.slice(0, 4));
  const calendario = { href: '/calendario', enlace: tr('Ver el calendario') };
  const feriado = feriadoDe(hoy);
  const fechas: Fecha[] = [];
  if (feriado) {
    fechas.push({ titulo: tr('Hoy es feriado en Chile'), nombre: tr(feriado.nombre), detalle: tr(feriado.detalle), icono: Flag, clase: 'text-rose-300', brillo: 'rgba(244,63,94,0.22)', ...calendario });
  }
  for (const f of festividadesDe(anio)[hoy] ?? []) {
    if (feriado && tr(feriado.nombre) === f.nombre) continue;   // Navidad ya salió como feriado
    fechas.push({ titulo: tr('Hoy se celebra'), ...f, ...calendario });
  }
  for (const a of artistas) {
    const partida = partidaEn(a, anio);
    if (partida?.fecha !== hoy) continue;
    fechas.push({
      titulo: tr('Hoy recordamos a'), nombre: a.nombre, detalle: textoPartida(partida.anios), icono: Flower2, clase: 'text-slate-300', brillo: 'rgba(148,163,184,0.2)',
      href: hrefArtista(a.nombre), enlace: tr('Ver su página'), foto: a.foto, recuerdo: true,
    });
  }
  return fechas.map(f => <Tarjeta key={f.nombre} fecha={f} hoy={hoy} />);
}

function Tarjeta({ fecha: { icono: Icono, ...f }, hoy }: { fecha: Fecha; hoy: string }) {
  return (
    <Link href={f.href} aria-label={`${f.titulo}: ${f.nombre}. ${f.enlace}`}
      className="group relative mb-4 block overflow-hidden rounded-3xl border border-white/15 bg-gray-900 shadow-xl hover:shadow-2xl transition-shadow animate-fade-in">
      <div aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(ellipse at left, ${f.brillo}, transparent 65%)` }} />
      {!f.recuerdo && <Confeti />}
      <div className="relative flex items-center gap-4 sm:gap-6 p-4 sm:p-6">
        {f.foto
          ? <img src={tmdb(f.foto, 'w185')} alt="" className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-full border-2 border-white/20 object-cover object-top grayscale" />
          : (
            <span className={`flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 ${f.clase}`}>
              <Icono size={28} aria-hidden />
            </span>
          )}
        <div className="min-w-0 flex-1">
          <p className={`text-[11px] sm:text-xs uppercase tracking-[0.25em] font-semibold ${f.clase}`}>{f.titulo}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold leading-tight text-white">{f.nombre}</h2>
          <p className="mt-1 text-sm text-gray-300">{fechaLarga(hoy)} · {f.detalle}</p>
          <span className={`mt-2 inline-flex items-center gap-1 text-sm font-semibold group-hover:gap-2 transition-all ${f.clase}`}>
            {f.enlace} <ArrowRight size={16} aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
