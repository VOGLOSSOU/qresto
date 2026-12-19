import type { ReactNode } from 'react';

// Univers graphique maison pour QResto : traits noirs, aplats dégradés aux
// couleurs Juna (vert #1A5C2A, orange #F4521E), visages expressifs, confettis
// décoratifs pour donner de l'énergie. Pas de photo ni d'icône tierce.

const INK = '#1A1A1A';
const SKIN = '#8B5A2B';
const SKIN_LIGHT = '#A8734A';

let gradientSeq = 0;
function scopedGradientIds(names: string[]): Record<string, string> {
  const scope = (gradientSeq += 1);
  return Object.fromEntries(names.map((n) => [n, `${n}-${scope}`]));
}

function Confetti({ seed = 0 }: { seed?: number }) {
  const dots = [
    { x: 46, y: 64, r: 5, c: '#F4521E' },
    { x: 452, y: 96, r: 7, c: '#FFC107' },
    { x: 430, y: 300, r: 5, c: '#1A5C2A' },
    { x: 36, y: 300, r: 6, c: '#F4521E' },
    { x: 60, y: 200, r: 4, c: '#FFC107' },
    { x: 470, y: 200, r: 4, c: '#2E7D40' },
  ];
  return (
    <g opacity={0.8}>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y + (seed % 2) * 4} r={d.r} fill={d.c} />
      ))}
    </g>
  );
}

function Sparkle({ cx, cy, size = 12, color = '#FFC107' }: { cx: number; cy: number; size?: number; color?: string }) {
  const r = size / 2;
  return (
    <path
      d={`M${cx} ${cy - r} L${cx + r * 0.28} ${cy - r * 0.28} L${cx + r} ${cy} L${cx + r * 0.28} ${cy + r * 0.28} L${cx} ${cy + r} L${cx - r * 0.28} ${cy + r * 0.28} L${cx - r} ${cy} L${cx - r * 0.28} ${cy - r * 0.28} Z`}
      fill={color}
      stroke={INK}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  );
}

function Steam({ x, y = 196 }: { x: number; y?: number }) {
  return (
    <path
      d={`M${x} ${y + 62} C ${x - 7} ${y + 48} ${x + 7} ${y + 38} ${x} ${y + 24} C ${x - 7} ${y + 10} ${x + 7} 0 ${x} ${y - 14}`}
      stroke="#FFFFFF"
      strokeWidth={4}
      strokeLinecap="round"
      fill="none"
      opacity={0.85}
    />
  );
}

/** Visage expressif réutilisable : grands yeux, reflet blanc, sourcils. */
function Face({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <ellipse cx={cx - 13} cy={cy} rx={7} ry={8.5} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
      <ellipse cx={cx + 13} cy={cy} rx={7} ry={8.5} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
      <circle cx={cx - 11} cy={cy + 2} r={3.4} fill={INK} />
      <circle cx={cx + 15} cy={cy + 2} r={3.4} fill={INK} />
      <circle cx={cx - 13} cy={cy - 1} r={1.2} fill="#FFFFFF" />
      <circle cx={cx + 13} cy={cy - 1} r={1.2} fill="#FFFFFF" />
      <path d={`M${cx - 20} ${cy - 11} q7 -5 13 -1`} stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <path d={`M${cx + 7} ${cy - 11} q6 -4 13 1`} stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <path d={`M${cx - 15} ${cy + 20} Q${cx} ${cy + 32} ${cx + 15} ${cy + 20}`} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      <circle cx={cx - 24} cy={cy + 16} r={6} fill="#F4521E" opacity={0.3} />
      <circle cx={cx + 24} cy={cy + 16} r={6} fill="#F4521E" opacity={0.3} />
    </g>
  );
}

/** Buste réutilisé sur les étapes 1 à 3 : même personnage, même pose, seul
 * l'écran du téléphone change — comme les cases d'une bande dessinée. */
export function CustomerBust({ screen, className }: { screen: ReactNode; className?: string }) {
  const g = scopedGradientIds(['bg', 'shirt', 'skin', 'screen']);
  return (
    <svg viewBox="0 0 260 260" className={className} role="img" aria-hidden="true">
      <defs>
        <radialGradient id={g.bg} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#F6FBF7" />
          <stop offset="100%" stopColor="#DCEEE1" />
        </radialGradient>
        <linearGradient id={g.shirt} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF6A3D" />
          <stop offset="100%" stopColor="#E0450F" />
        </linearGradient>
        <linearGradient id={g.skin} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={SKIN_LIGHT} />
          <stop offset="100%" stopColor={SKIN} />
        </linearGradient>
        <linearGradient id={g.screen} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F3FAFF" />
          <stop offset="100%" stopColor="#DCEEFC" />
        </linearGradient>
      </defs>

      <circle cx={130} cy={130} r={122} fill={`url(#${g.bg})`} />
      <Confetti seed={1} />

      <ellipse cx={130} cy={248} rx={78} ry={10} fill={INK} opacity={0.08} />

      {/* buste / chemise */}
      <path
        d="M54 250 C54 176 80 148 118 148 L142 148 C180 148 206 176 206 250 Z"
        fill={`url(#${g.shirt})`}
        stroke={INK}
        strokeWidth={4}
      />
      <path d="M118 148 L130 168 L142 148" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />

      {/* tête */}
      <circle cx={130} cy={96} r={42} fill={`url(#${g.skin})`} stroke={INK} strokeWidth={4} />
      {/* cheveux courts arrondis */}
      <path
        d="M86 94 C83 52 104 24 130 24 C156 24 177 52 174 94 C174 78 156 64 130 64 C104 64 86 78 86 94 Z"
        fill={INK}
      />
      <Face cx={130} cy={100} />

      {/* bras tendu vers le téléphone */}
      <path d="M182 196 C206 172 222 150 230 124" stroke={`url(#${g.skin})`} strokeWidth={20} fill="none" strokeLinecap="round" />
      <circle cx={232} cy={118} r={13} fill={`url(#${g.skin})`} stroke={INK} strokeWidth={3} />

      {/* téléphone */}
      <rect x={196} y={32} width={62} height={106} rx={12} fill={INK} />
      <rect x={202} y={40} width={50} height={90} rx={6} fill={`url(#${g.screen})`} />
      {screen}
      <circle cx={227} cy={37} r={1.6} fill="#555" />
    </svg>
  );
}

export function ScanScreen() {
  return (
    <g>
      <path d="M212 54 h8 v8" stroke="#1A5C2A" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <path d="M242 54 h-8 v8" stroke="#1A5C2A" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <path d="M212 116 h8 v-8" stroke="#1A5C2A" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <path d="M242 116 h-8 v-8" stroke="#1A5C2A" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <rect x={220} y={70} width={24} height={24} rx={2} fill="none" stroke={INK} strokeWidth={2} opacity={0.75} />
      {[0, 1, 2].map((row) =>
        [0, 1, 2].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={222 + col * 7}
            y={72 + row * 7}
            width={5}
            height={5}
            fill={(row + col) % 2 === 0 ? INK : 'transparent'}
          />
        )),
      )}
    </g>
  );
}

export function OrderScreen() {
  return (
    <g>
      {[0, 1, 2].map((row) => (
        <g key={row} transform={`translate(0 ${row * 26})`}>
          <rect x={210} y={50} width={18} height={18} rx={5} fill="#F4521E" opacity={0.9} />
          <rect x={233} y={53} width={16} height={4.5} rx={2.25} fill={INK} opacity={0.8} />
          <rect x={233} y={61} width={10} height={3} rx={1.5} fill={INK} opacity={0.35} />
        </g>
      ))}
      <circle cx={246} cy={130} r={13} fill="#1A5C2A" stroke={INK} strokeWidth={2.5} />
      <path d="M246 124 v12 M240 130 h12" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

export function PayScreen() {
  return (
    <g>
      <circle cx={227} cy={86} r={25} fill="#1A5C2A" />
      <text x={227} y={95} fontSize={22} fontWeight={700} fill="#FFFFFF" textAnchor="middle">
        ₣
      </text>
      <circle cx={203} cy={56} r={10} fill="#FFC107" stroke={INK} strokeWidth={2} />
      <text x={203} y={60} fontSize={9} fontWeight={700} fill={INK} textAnchor="middle">
        100
      </text>
      <circle cx={250} cy={54} r={8} fill="#FFC107" stroke={INK} strokeWidth={2} />
      <path d="M210 120 l11 11 l20 -20" stroke="#1A5C2A" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function HeroIllustration({ className }: { className?: string }) {
  const g = scopedGradientIds(['bg', 'wood', 'shirt', 'skin', 'rice', 'screen']);
  return (
    <svg viewBox="0 0 520 440" className={className} role="img" aria-hidden="true">
      <defs>
        <radialGradient id={g.bg} cx="38%" cy="28%" r="75%">
          <stop offset="0%" stopColor="#F6FBF7" />
          <stop offset="100%" stopColor="#D9ECDF" />
        </radialGradient>
        <linearGradient id={g.wood} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E3AD72" />
          <stop offset="100%" stopColor="#B87D43" />
        </linearGradient>
        <linearGradient id={g.shirt} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF6A3D" />
          <stop offset="100%" stopColor="#E0450F" />
        </linearGradient>
        <linearGradient id={g.skin} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={SKIN_LIGHT} />
          <stop offset="100%" stopColor={SKIN} />
        </linearGradient>
        <radialGradient id={g.rice} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#F3C06A" />
          <stop offset="100%" stopColor="#D98F22" />
        </radialGradient>
        <linearGradient id={g.screen} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F3FAFF" />
          <stop offset="100%" stopColor="#DCEEFC" />
        </linearGradient>
      </defs>

      <circle cx={260} cy={214} r={216} fill={`url(#${g.bg})`} />
      <Confetti seed={0} />
      <Sparkle cx={70} cy={120} size={14} color="#FFC107" />
      <Sparkle cx={440} cy={350} size={12} color="#2E7D40" />

      <ellipse cx={270} cy={400} rx={200} ry={16} fill={INK} opacity={0.08} />

      {/* buste du client, assis derrière la table */}
      <path
        d="M70 338 C70 258 96 228 130 228 L150 228 C184 228 210 258 210 338 Z"
        fill={`url(#${g.shirt})`}
        stroke={INK}
        strokeWidth={4.5}
      />
      <path d="M130 228 L140 250 L150 228" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={140} cy={184} r={44} fill={`url(#${g.skin})`} stroke={INK} strokeWidth={4.5} />
      <path
        d="M90 182 C87 134 112 102 140 102 C168 102 193 134 190 182 C190 163 168 148 140 148 C112 148 90 163 90 182 Z"
        fill={INK}
      />
      <Face cx={140} cy={190} />

      {/* bras + téléphone brandi vers le QR de table */}
      <path d="M190 246 C 220 216 246 196 266 180" stroke={`url(#${g.skin})`} strokeWidth={20} fill="none" strokeLinecap="round" />
      <g transform="rotate(-8 290 168)">
        <rect x={262} y={118} width={56} height={100} rx={12} fill={INK} />
        <rect x={268} y={126} width={44} height={84} rx={6} fill={`url(#${g.screen})`} />
        <path d="M276 138 h7 v7" stroke="#1A5C2A" strokeWidth={3} fill="none" />
        <path d="M305 138 h-7 v7" stroke="#1A5C2A" strokeWidth={3} fill="none" />
        <path d="M276 196 h7 v-7" stroke="#1A5C2A" strokeWidth={3} fill="none" />
        <path d="M305 196 h-7 v-7" stroke="#1A5C2A" strokeWidth={3} fill="none" />
        <rect x={283} y={152} width={24} height={24} rx={2} fill="none" stroke={INK} strokeWidth={2} opacity={0.7} />
      </g>
      <Sparkle cx={332} cy={126} size={18} />
      <Sparkle cx={348} cy={156} size={11} color="#F4521E" />

      {/* table */}
      <ellipse cx={272} cy={338} rx={198} ry={54} fill={`url(#${g.wood})`} stroke={INK} strokeWidth={4.5} />
      <ellipse cx={272} cy={326} rx={198} ry={30} fill="#FFFFFF" opacity={0.08} />

      {/* assiette + riz */}
      <ellipse cx={210} cy={332} rx={5} ry={2} fill={INK} opacity={0.1} />
      <circle cx={210} cy={322} r={44} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
      <circle cx={210} cy={322} r={37} fill="none" stroke="#E7E7E7" strokeWidth={2} />
      <ellipse cx={210} cy={314} rx={29} ry={18} fill={`url(#${g.rice})`} stroke={INK} strokeWidth={3} />
      <path d="M194 310 q8 -6 16 0" stroke="#A8661A" strokeWidth={2.3} fill="none" strokeLinecap="round" />
      <path d="M198 320 q10 -6 18 2" stroke="#A8661A" strokeWidth={2.3} fill="none" strokeLinecap="round" />
      <circle cx={225} cy={306} r={5} fill="#D32F2F" stroke={INK} strokeWidth={1.5} />
      <Steam x={200} y={252} />
      <Steam x={224} y={252} />

      {/* présentoir QR sur la table */}
      <g>
        <rect x={346} y={282} width={88} height={98} rx={12} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`qr-${row}-${col}`}
              x={359 + col * 15}
              y={294 + row * 15}
              width={11}
              height={11}
              rx={1.5}
              fill={(row * 3 + col * 2) % 3 === 0 ? INK : 'transparent'}
            />
          )),
        )}
        <rect x={346} y={366} width={88} height={14} rx={3} fill="#1A5C2A" />
      </g>
    </svg>
  );
}

export function DashboardIllustration({ className }: { className?: string }) {
  const g = scopedGradientIds(['bg', 'screen']);
  const statuses = ['#9E9E9E', '#F57C00', '#388E3C', '#1A5C2A', '#388E3C', '#9E9E9E'];
  return (
    <svg viewBox="0 0 260 260" className={className} role="img" aria-hidden="true">
      <defs>
        <radialGradient id={g.bg} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#F6FBF7" />
          <stop offset="100%" stopColor="#DCEEE1" />
        </radialGradient>
        <linearGradient id={g.screen} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F3F7F4" />
        </linearGradient>
      </defs>
      <circle cx={130} cy={130} r={122} fill={`url(#${g.bg})`} />
      <Confetti seed={1} />

      <ellipse cx={130} cy={214} rx={70} ry={9} fill={INK} opacity={0.08} />
      {/* pied de l'écran */}
      <rect x={122} y={178} width={16} height={28} fill={INK} />
      <rect x={96} y={202} width={68} height={10} rx={5} fill={INK} />

      {/* écran */}
      <rect x={38} y={56} width={184} height={128} rx={14} fill={INK} />
      <rect x={48} y={66} width={164} height={108} rx={8} fill={`url(#${g.screen})`} />

      {/* mini graphique */}
      <g>
        {[28, 46, 36, 54].map((h, i) => (
          <rect key={i} x={58 + i * 21} y={140 - h} width={15} height={h} rx={4} fill={i % 2 === 0 ? '#1A5C2A' : '#F4521E'} />
        ))}
      </g>
      <path d="M58 100 L79 80 L100 92 L121 64 L142 76" stroke="#2E7D40" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.5} />

      {/* grille de statuts de tables */}
      <g>
        {statuses.map((color, i) => (
          <rect
            key={i}
            x={154 + (i % 2) * 26}
            y={78 + Math.floor(i / 2) * 26}
            width={21}
            height={21}
            rx={6}
            fill={color}
            stroke={INK}
            strokeWidth={1.8}
          />
        ))}
      </g>

      <Sparkle cx={216} cy={58} size={16} color="#F4521E" />
    </svg>
  );
}
