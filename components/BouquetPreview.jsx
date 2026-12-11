'use client';
// Montaje ilustrado del ramo en SVG, por capas: papel, tallos, flores, envoltura frontal y listón.
// Es una referencia visual, NO una fotografía del arreglo final.

function parse(hex) {
  let h = String(hex || '#888888').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n) || h.length !== 6) return [136, 136, 136];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, amt) {
  // amt > 0 aclara, amt < 0 oscurece (-1..1)
  const [r, g, b] = parse(hex);
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const f = (c) => Math.round((t - c) * p + c);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function luminance(hex) {
  const [r, g, b] = parse(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function Head({ kind, color, r, x, y, rot }) {
  const dark = shade(color, -0.35);
  const light = shade(color, 0.3);
  const petals = (n, rx, ry, off, fill, stroke) =>
    Array.from({ length: n }).map((_, i) => (
      <ellipse key={i} cx={0} cy={-off} rx={rx} ry={ry} fill={fill} stroke={stroke} strokeWidth="0.6"
        transform={`rotate(${(360 / n) * i})`} />
    ));
  let body;
  switch (kind) {
    case 'gerbera':
      body = (<>
        {petals(18, r * 0.12, r * 0.55, r * 0.45, color, dark)}
        {petals(14, r * 0.12, r * 0.42, r * 0.35, light, dark)}
        <circle r={r * 0.2} fill="#2b1d12" />
        <circle r={r * 0.1} fill="#6b4a22" />
      </>);
      break;
    case 'sunflower':
      body = (<>
        {petals(18, r * 0.12, r * 0.5, r * 0.55, color, dark)}
        {petals(18, r * 0.11, r * 0.42, r * 0.4, light, dark)}
        <circle r={r * 0.42} fill="#3b2713" />
        <circle r={r * 0.28} fill="#5a3b1b" />
      </>);
      break;
    case 'tulip':
      body = (<>
        <path d={`M ${-r * 0.55} ${-r * 0.1} Q ${-r * 0.6} ${r * 0.7} 0 ${r * 0.75} Q ${r * 0.6} ${r * 0.7} ${r * 0.55} ${-r * 0.1} Q ${r * 0.3} ${-r * 0.7} 0 ${-r * 0.85} Q ${-r * 0.3} ${-r * 0.7} ${-r * 0.55} ${-r * 0.1} Z`} fill={color} stroke={dark} strokeWidth="0.6" />
        <path d={`M 0 ${-r * 0.85} Q ${-r * 0.35} ${r * 0.1} 0 ${r * 0.75} Q ${r * 0.35} ${r * 0.1} 0 ${-r * 0.85} Z`} fill={light} opacity="0.75" />
      </>);
      break;
    case 'lily':
      body = (<>
        {petals(6, r * 0.2, r * 0.8, r * 0.5, color, dark)}
        {petals(6, r * 0.1, r * 0.55, r * 0.32, light, dark)}
        {Array.from({ length: 6 }).map((_, i) => (
          <circle key={i} cx={Math.cos((i * Math.PI) / 3) * r * 0.18} cy={Math.sin((i * Math.PI) / 3) * r * 0.18} r={r * 0.05} fill="#7a4b1b" />
        ))}
      </>);
      break;
    case 'carnation':
      body = (<>
        {Array.from({ length: 12 }).map((_, i) => (
          <circle key={i} cx={Math.cos((i * Math.PI) / 6) * r * 0.62} cy={Math.sin((i * Math.PI) / 6) * r * 0.62} r={r * 0.34} fill={color} stroke={dark} strokeWidth="0.5" />
        ))}
        <circle r={r * 0.55} fill={light} stroke={dark} strokeWidth="0.5" />
        <circle r={r * 0.25} fill={color} />
      </>);
      break;
    case 'alstroemeria':
      body = (<>
        {petals(6, r * 0.28, r * 0.6, r * 0.45, color, dark)}
        {petals(6, r * 0.08, r * 0.3, r * 0.3, dark, 'none')}
        <circle r={r * 0.12} fill="#f1e4a0" />
      </>);
      break;
    case 'hydrangea':
      body = (<>
        {Array.from({ length: 22 }).map((_, i) => {
          const a = i * 2.399;
          const d = Math.sqrt(i / 22) * r * 0.85;
          return <circle key={i} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={r * 0.24} fill={i % 3 === 0 ? light : color} stroke={dark} strokeWidth="0.4" />;
        })}
      </>);
      break;
    case 'rose':
      body = (<>
        <circle r={r} fill={color} stroke={dark} strokeWidth="0.7" />
        <circle r={r * 0.78} fill={shade(color, -0.12)} stroke={dark} strokeWidth="0.5" />
        <path d={`M ${-r * 0.5} 0 Q 0 ${-r * 0.7} ${r * 0.5} 0 Q 0 ${r * 0.6} ${-r * 0.3} ${r * 0.1}`} fill="none" stroke={dark} strokeWidth="0.8" />
        <circle r={r * 0.45} fill={color} stroke={dark} strokeWidth="0.5" />
        <path d={`M ${-r * 0.25} 0 Q 0 ${-r * 0.35} ${r * 0.25} 0 Q 0 ${r * 0.3} ${-r * 0.1} ${r * 0.05}`} fill="none" stroke={dark} strokeWidth="0.8" />
        <circle r={r * 0.15} fill={light} opacity="0.55" />
      </>);
      break;
    default:
      body = (<>
        {petals(5, r * 0.4, r * 0.55, r * 0.5, color, dark)}
        <circle r={r * 0.22} fill="#f0d98a" />
      </>);
  }
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}>{body}</g>;
}

export default function BouquetPreview({ stems = [], wrapHex = '#e9dcc8', ribbon = null, maxHeads = 36, label = true }) {
  const total = stems.length;
  // Si hay más tallos que los que caben, se dibuja una muestra proporcional.
  let shown = stems;
  if (total > maxHeads) {
    shown = Array.from({ length: maxHeads }).map((_, i) => stems[Math.floor((i * total) / maxHeads)]);
  }
  const n = shown.length;
  const cx = 200;
  const cy = 190;
  const spread = Math.min(1, 0.55 + n * 0.03);
  const R = 118 * spread;
  const headR = n <= 6 ? 34 : n <= 12 ? 28 : n <= 20 ? 23 : 19;

  const heads = shown.map((s, i) => {
    const a = i * 2.39996; // ángulo áureo
    const d = n === 1 ? 0 : Math.sqrt((i + 0.5) / n) * R;
    return {
      ...s,
      x: cx + Math.cos(a) * d * 1.05,
      y: cy + Math.sin(a) * d * 0.85 - (n > 1 ? 4 : 0),
      rot: (i * 47) % 360,
      r: headR * (0.9 + ((i * 37) % 20) / 100),
    };
  });
  // las flores más bajas se dibujan después (delante)
  const ordered = [...heads].sort((a, b) => a.y - b.y);

  const paperDark = shade(wrapHex, -0.18);
  const paperLight = shade(wrapHex, 0.12);
  const ribbonText = ribbon?.text?.trim();
  const ribbonHex = ribbon?.hex || '#d9c7a3';
  const textColor = luminance(ribbonHex) > 0.55 ? '#1a1a1a' : '#f6f2ea';
  // Un listón muy oscuro necesita un borde claro para distinguirse del fondo negro.
  const ribbonStroke = luminance(ribbonHex) < 0.2 ? '#7a7468' : shade(ribbonHex, -0.3);

  return (
    <svg viewBox="0 0 400 540" role="img" aria-label="Vista previa ilustrativa de tu ramo">
      {/* hojas de relleno */}
      <g opacity="0.9">
        {[-1, 1].map((s) => (
          <g key={s}>
            <ellipse cx={cx + s * 105} cy={cy + 20} rx="16" ry="48" fill="#27402e" transform={`rotate(${s * 38} ${cx + s * 105} ${cy + 20})`} />
            <ellipse cx={cx + s * 78} cy={cy - 70} rx="13" ry="40" fill="#2f4d36" transform={`rotate(${s * 18} ${cx + s * 78} ${cy - 70})`} />
          </g>
        ))}
      </g>
      {/* papel trasero */}
      <path d={`M ${cx} 452 L 72 250 Q ${cx} 190 328 250 Z`} fill={paperDark} />
      {/* tallos */}
      <g stroke="#3f6b49" strokeWidth="3" strokeLinecap="round" fill="none">
        {heads.map((h, i) => (
          <path key={i} d={`M ${cx} 430 Q ${(cx + h.x) / 2} ${(430 + h.y) / 2} ${h.x} ${h.y}`} />
        ))}
      </g>
      {/* flores */}
      {ordered.map((h, i) => (
        <Head key={i} kind={h.kind} color={h.color} r={h.r} x={h.x} y={h.y} rot={h.rot} />
      ))}
      {/* envoltura frontal */}
      <path d={`M ${cx} 462 L 88 300 Q 140 322 ${cx} 330 Z`} fill={wrapHex} stroke={paperDark} strokeWidth="0.8" />
      <path d={`M ${cx} 462 L 312 300 Q 260 322 ${cx} 330 Z`} fill={paperLight} stroke={paperDark} strokeWidth="0.8" />
      <path d={`M ${cx} 462 L ${cx} 330`} stroke={paperDark} strokeWidth="0.8" opacity="0.6" />
      {/* listón y lazo */}
      {ribbon && (
        <g>
          <path d={`M ${cx - 36} 408 Q ${cx} 424 ${cx + 36} 408 L ${cx + 40} 424 Q ${cx} 440 ${cx - 40} 424 Z`} fill={ribbonHex} stroke={ribbonStroke} strokeWidth="0.6" />
          <path d={`M ${cx} 416 C ${cx - 50} 380 ${cx - 64} 424 ${cx} 418 Z`} fill={ribbonHex} stroke={ribbonStroke} strokeWidth="0.6" />
          <path d={`M ${cx} 416 C ${cx + 50} 380 ${cx + 64} 424 ${cx} 418 Z`} fill={ribbonHex} stroke={ribbonStroke} strokeWidth="0.6" />
          <circle cx={cx} cy="417" r="7" fill={shade(ribbonHex, -0.15)} />
          <path d={`M ${cx - 4} 422 Q ${cx - 20} 470 ${cx - 34} 490 L ${cx - 16} 490 Q ${cx - 6} 460 ${cx} 424 Z`} fill={ribbonHex} stroke={ribbonStroke} strokeWidth="0.6" />
          <path d={`M ${cx + 4} 422 Q ${cx + 20} 470 ${cx + 34} 490 L ${cx + 16} 490 Q ${cx + 6} 460 ${cx} 424 Z`} fill={ribbonHex} stroke={ribbonStroke} strokeWidth="0.6" />
        </g>
      )}
      {/* tira con el texto del listón */}
      {ribbon && ribbonText && (
        <g>
          <rect x="70" y="498" width="260" height="28" fill={ribbonHex} stroke={ribbonStroke} strokeWidth="0.6" />
          <text x={cx} y="517" textAnchor="middle" fontFamily="Georgia, serif" fontSize={ribbonText.length > 26 ? 11 : 15} fill={textColor} letterSpacing="1">
            {ribbonText.length > 40 ? ribbonText.slice(0, 40) + '…' : ribbonText}
          </text>
        </g>
      )}
      {label && total > maxHeads && (
        <text x="390" y="20" textAnchor="end" fontSize="11" fill="#cdb68a" fontFamily="sans-serif">{total} tallos (muestra)</text>
      )}
      {total === 0 && (
        <text x={cx} y="200" textAnchor="middle" fontSize="15" fill="#a9a49b" fontFamily="Georgia, serif">
          Elige tus flores para ver tu ramo
        </text>
      )}
    </svg>
  );
}
