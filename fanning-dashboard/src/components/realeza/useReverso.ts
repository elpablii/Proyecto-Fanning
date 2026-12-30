import { useState } from 'react';

// El reverso de las cartas se dibuja recién cuando hace falta: al pasar el mouse por encima (así ya
// está listo para el giro) o al voltearla con un toque o el teclado. Después queda puesto.
export function useReverso(): [boolean, () => void] {
  const [listo, setListo] = useState(false);
  return [listo, () => setListo(true)];
}
