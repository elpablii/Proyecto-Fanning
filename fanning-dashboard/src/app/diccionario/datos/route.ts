import { getDiccionario } from '@/lib/data';

// Las ~28.000 palabras del Diccionario Fanning como un JSON aparte que se genera en el build.
// La página no las trae (pesan más de 2 MB): las pide recién al buscar, filtrar o avanzar.
export const dynamic = 'force-static';

export function GET() {
  return Response.json({ palabras: getDiccionario().palabras });
}
