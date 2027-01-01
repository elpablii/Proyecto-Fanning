// Confeti para los cumpleaños y los feriados: posiciones y colores fijos (no al azar), así el build y el navegador coinciden.
const COLORES_CONFETI = ['#f9a8d4', '#fcd34d', '#c4b5fd', '#67e8f9', '#fda4af'];
export default function Confeti() {
  return (
    <div aria-hidden className="caja-confeti adorno-en-pantalla pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 28 }, (_, i) => (
        <span key={i} className="confeti" style={{
          left: `${(i * 37) % 100}%`,
          background: COLORES_CONFETI[i % COLORES_CONFETI.length],
          animationDelay: `${((i * 0.53) % 4).toFixed(2)}s`,
          animationDuration: `${3.5 + ((i * 0.7) % 2.5)}s`,
          transform: `rotate(${(i * 47) % 360}deg)`,
        }} />
      ))}
    </div>
  );
}
