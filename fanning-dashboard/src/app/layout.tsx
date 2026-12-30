import type { Metadata } from "next";
import { Outfit, Geist_Mono, Quattrocento_Sans } from "next/font/google";
import "./globals.css";
import Preferencias from "@/components/ui/Preferencias";
import ProveedorIdioma from "@/components/ui/ProveedorIdioma";
import TemaSelector from "@/components/ui/TemaSelector";
import { SCRIPT_TEMA } from "@/lib/tema";

// Solo para la Realeza: clase font-real (ver globals.css).
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  preload: false,
});

// Letra general de la página (font-sans): sin remates, de proporciones clásicas.
const quattrocento = Quattrocento_Sans({
  variable: "--font-quattrocento",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Proyecto Fanning",
  description: "El Proyecto Fanning aprende inglés con películas y series: aquí se ve el vocabulario, la comprensión y el nivel MCER de cada título.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // data-tema lo pone el script antes de pintar (ver TemaSelector) y lang cambia con el idioma, por eso no coincide con el build.
    <html
      lang="es"
      className={`${outfit.variable} ${geistMono.variable} ${quattrocento.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Los pósters y las fotos vienen de TMDB: la conexión se abre antes de pedir el primero */}
        <link rel="preconnect" href="https://image.tmdb.org" />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ProveedorIdioma>
          {children}
          <div className="fixed bottom-4 right-4 z-40 flex items-end gap-2 print:hidden">
            <Preferencias />
            <TemaSelector />
          </div>
        </ProveedorIdioma>
      </body>
    </html>
  );
}
