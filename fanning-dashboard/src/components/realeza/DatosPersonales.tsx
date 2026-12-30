"use client";

import type { ReactNode } from 'react';
import { idiomaActual, tr, trp } from '@/lib/idioma';
import type { Artista } from '@/lib/realeza';
import { edad, fechaLarga } from '@/components/realeza/Cumpleanos';

const SIGNOS: [number, string][] = [   // hasta qué día (mes * 100 + día) va cada signo
  [119, 'Capricornio'], [218, 'Acuario'], [320, 'Piscis'], [419, 'Aries'], [520, 'Tauro'], [620, 'Géminis'], [722, 'Cáncer'],
  [822, 'Leo'], [922, 'Virgo'], [1022, 'Libra'], [1121, 'Escorpio'], [1221, 'Sagitario'], [1231, 'Capricornio'],
];
function signo(nacimiento: string): string {
  const dia = Number(nacimiento.slice(5, 7)) * 100 + Number(nacimiento.slice(8, 10));
  return SIGNOS.find(([hasta]) => dia <= hasta)![1];
}

const nombrePais = (codigo: string) => new Intl.DisplayNames([idiomaActual()], { type: 'region' }).of(codigo) ?? codigo;

// Imagen y no emoji: Windows no dibuja las banderas en emoji. Las baja origen_realeza.py.
function Pais({ codigo }: { codigo: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <img src={`/banderas/${codigo.toLowerCase()}.png`} alt="" width={24} height={16} loading="lazy" className="h-4 w-6 rounded-[3px] object-cover ring-1 ring-white/20" />
      {nombrePais(codigo)}
    </span>
  );
}

// Quién es fuera del proyecto: dónde nació, sus nacionalidades, su nombre completo…
export default function DatosPersonales({ artista, hoy, color }: { artista: Artista; hoy: string; color: string }) {
  const { origen, nacimiento, fallecimiento } = artista;
  const lugar = idiomaActual() === 'en' ? origen?.lugar_en ?? origen?.lugar : origen?.lugar;
  const nacionalidades = origen?.nacionalidades ?? [];

  const datos: [string, ReactNode][] = [];
  if (origen?.nombre_completo) datos.push([tr('Nombre completo'), origen.nombre_completo]);
  if (nacimiento) datos.push([tr('Fecha de nacimiento'), fechaLarga(nacimiento, true)]);
  if (nacimiento && !fallecimiento) datos.push([tr('Edad'), trp`${edad(nacimiento, hoy)} años`]);
  if (nacimiento && fallecimiento) datos.push([tr('Falleció'), trp`${fechaLarga(fallecimiento, true)}, a los ${edad(nacimiento, fallecimiento)} años`]);
  if (lugar || origen?.pais) {
    datos.push([tr('Nació en'), <span key="lugar" className="flex flex-col gap-1">{lugar}{origen?.pais && <Pais codigo={origen.pais} />}</span>]);
  }
  if (nacionalidades.length) {
    datos.push([nacionalidades.length === 1 ? tr('Nacionalidad') : tr('Nacionalidades'),
      <span key="nac" className="flex flex-col gap-1">{nacionalidades.map(c => <Pais key={c} codigo={c} />)}</span>]);
  }
  if (nacimiento) datos.push([tr('Signo zodiacal'), tr(signo(nacimiento))]);
  if (!datos.length) return null;

  return (
    <section aria-labelledby="vida" className="mb-14 rounded-3xl border border-white/10 bg-gray-950/50 p-5 sm:p-6">
      <h2 id="vida" className={`text-xl font-bold mb-4 ${color}`}>{tr('Sobre su vida')}</h2>
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5">
        {datos.map(([nombre, valor]) => (
          <div key={nombre}>
            <dt className="text-sm text-gray-400">{nombre}</dt>
            <dd className="mt-0.5 font-semibold text-white">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-xs text-gray-500">{tr('Datos de TMDB y Wikidata.')}</p>
    </section>
  );
}
