"use client";

import Link from 'next/link';
import { ArrowRight, Flag } from 'lucide-react';
import { feriadoDe } from '@/lib/feriados';
import { tr } from '@/lib/idioma';
import Confeti from '@/components/ui/Confeti';
import { fechaLarga, useHoy } from '@/components/realeza/Cumpleanos';

// Si hoy es feriado en Chile, su tarjeta en la portada, junto a la de la Reina o Rey del día.
export default function FeriadoDeHoy() {
  // En el build no hay fecha: si se publica un día feriado, el HTML no debe anunciarlo los demás días.
  const hoy = useHoy('');
  const feriado = hoy ? feriadoDe(hoy) : undefined;
  if (!feriado) return null;
  return (
    <Link href="/calendario" aria-label={`${tr('Hoy es feriado en Chile')}: ${tr(feriado.nombre)}. ${tr('Ver el calendario')}`}
      className="group relative mb-4 block overflow-hidden rounded-3xl border border-rose-400/30 bg-gray-900 shadow-xl hover:shadow-2xl transition-shadow animate-fade-in">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_left,rgba(244,63,94,0.22),transparent_60%),radial-gradient(ellipse_at_right,rgba(59,130,246,0.18),transparent_55%)]" />
      <Confeti />
      <div className="relative flex items-center gap-4 sm:gap-6 p-4 sm:p-6">
        <span className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
          <Flag size={28} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs uppercase tracking-[0.25em] font-semibold text-rose-300">{tr('Hoy es feriado en Chile')}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold leading-tight text-white">{tr(feriado.nombre)}</h2>
          <p className="mt-1 text-sm text-gray-300">{fechaLarga(hoy)} · {tr(feriado.detalle)}</p>
          <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-rose-300 group-hover:gap-2 transition-all">
            {tr('Ver el calendario')} <ArrowRight size={16} aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
