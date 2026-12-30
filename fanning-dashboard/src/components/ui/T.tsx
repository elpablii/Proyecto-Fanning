"use client";

import type { ReactNode } from 'react';
import { tr } from '@/lib/idioma';

// Un texto traducible dentro de un componente de servidor (Reglas, la página de cada palabra): el
// servidor lo escribe en español y el navegador lo cambia. Lo que no es texto pasa tal cual.
export default function T({ children }: { children: ReactNode }) {
  return typeof children === 'string' ? tr(children) : children;
}
