"use client";

import { Fragment, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { cambiarIdioma, idiomaActual, idiomaGuardado, suscribirIdioma } from '@/lib/idioma';

// Al cambiar el idioma cambia la `key`: toda la página se dibuja de nuevo con los textos del otro.
export default function ProveedorIdioma({ children }: { children: ReactNode }) {
  const idioma = useSyncExternalStore(suscribirIdioma, idiomaActual, () => 'es' as const);
  useEffect(() => {
    if (idiomaGuardado() !== idiomaActual()) cambiarIdioma(idiomaGuardado()).catch(() => { /* sin conexión: queda en español */ });
  }, []);
  return <Fragment key={idioma}>{children}</Fragment>;
}
