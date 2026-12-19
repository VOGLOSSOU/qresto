import type { ReactNode } from 'react';

// Petit univers graphique "BD" maison pour QResto : traits noirs épais,
// aplats de couleur, aux teintes de la charte Juna (vert #1A5C2A, orange
// #F4521E), pas de photo ni d'icône tierce.

const INK = '#1A1A1A';
const SKIN = '#8B5A2B';
const WOOD = '#C9935B';
const RICE = '#E8A33D';
const SCREEN_BG = '#EAF4FF';

function Sparkle({ cx, cy, size = 12, color = '#FFC107' }: { cx: number; cy: number; size?: number; color?: string }) {
  const r = size / 2;
  return (
    <path
      d={`M${cx} ${cy - r} L${cx + r * 0.28} ${cy - r * 0.28} L${cx + r} ${cy} L${cx + r * 0.28} ${cy + r * 0.28} L${cx} ${cy + r} L${cx - r * 0.28} ${cy + r * 0.28} L${cx - r} ${cy} L${cx - r * 0.28} ${cy - r * 0.28} Z`}
      fill={color}
      stroke={INK}
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
  );
}

function Steam({ x, color = '#FFFFFF' }: { x: number; color?: string }) {
  return (
    <path
      d={`M${x} 258 C ${x - 6} 246 ${x + 6} 238 ${x} 226 C ${x - 6} 214 ${x + 6} 206 ${x} 196`}
      stroke={color}
      strokeWidth={3.5}
      strokeLinecap="round"
      fill="none"
      opacity={0.85}
    />
  );
}

/** Buste réutilisé sur les étapes 1 à 3 : même personnage, même pose, seul
 * l'écran du téléphone change — comme les cases d'une bande dessinée. */
export function CustomerBust({ screen, className }: { screen: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 260 240" className={className} role="img" aria-hidden="true">
      <path
        d="M130 16 C205 10 248 60 250 125 C252 190 206 228 130 232 C54 228 8 190 10 125 C12 60 55 10 130 16 Z"
        fill="#EEF5F0"
      />

      {/* buste / chemise */}
      <path
        d="M58 232 C58 166 82 140 118 140 L142 140 C178 140 202 166 202 232 Z"
        fill="#F4521E"
        stroke={INK}
        strokeWidth={4}
      />

      {/* tête */}
      <circle cx={130} cy={92} r={38} fill={SKIN} stroke={INK} strokeWidth={4} />
      {/* cheveux */}
      <path
        d="M92 90 C90 54 108 30 130 30 C152 30 170 54 168 90 C168 76 152 64 130 64 C108 64 92 76 92 90 Z"
        fill={INK}
      />
      {/* visage */}
      <circle cx={117} cy={96} r={4} fill={INK} />
      <circle cx={143} cy={96} r={4} fill={INK} />
      <path d="M112 112 Q130 126 148 112" stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />

      {/* bras tendu vers le téléphone */}
      <path
        d="M186 182 C208 160 222 140 230 118"
        stroke={SKIN}
        strokeWidth={18}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx={232} cy={112} r={12} fill={SKIN} stroke={INK} strokeWidth={3} />

      {/* téléphone */}
      <rect x={198} y={38} width={58} height={100} rx={10} fill={INK} />
      <rect x={203} y={46} width={48} height={84} rx={5} fill={SCREEN_BG} />
      {screen}
    </svg>
  );
}

export function ScanScreen() {
  return (
    <g>
      <path d="M210 56 h8 v8" stroke="#1A5C2A" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M244 56 h-8 v8" stroke="#1A5C2A" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M210 112 h8 v-8" stroke="#1A5C2A" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M244 112 h-8 v-8" stroke="#1A5C2A" strokeWidth={3} fill="none" strokeLinecap="round" />
      {[0, 1, 2].map((row) =>
        [0, 1, 2].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={218 + col * 8}
            y={70 + row * 8}
            width={6}
            height={6}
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
        <g key={row} transform={`translate(0 ${row * 24})`}>
          <rect x={210} y={54} width={16} height={16} rx={4} fill="#F4521E" opacity={0.85} />
          <rect x={231} y={57} width={22} height={4} rx={2} fill={INK} opacity={0.75} />
          <rect x={231} y={64} width={14} height={3} rx={1.5} fill={INK} opacity={0.4} />
        </g>
      ))}
      <circle cx={248} cy={126} r={11} fill="#1A5C2A" stroke={INK} strokeWidth={2.5} />
      <path d="M248 121 v10 M243 126 h10" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

export function PayScreen() {
  return (
    <g>
      <circle cx={227} cy={88} r={22} fill="#1A5C2A" />
      <text x={227} y={95} fontSize={20} fontWeight={700} fill="#FFFFFF" textAnchor="middle">
        ₣
      </text>
      <circle cx={205} cy={60} r={9} fill="#FFC107" stroke={INK} strokeWidth={2} />
      <circle cx={248} cy={58} r={7} fill="#FFC107" stroke={INK} strokeWidth={2} />
      <path d="M212 118 l10 10 l18 -18" stroke="#1A5C2A" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 420" className={className} role="img" aria-hidden="true">
      <path
        d="M260 18 C380 8 486 92 492 204 C498 316 414 402 284 408 C154 414 36 372 18 250 C0 128 102 30 260 18 Z"
        fill="#EEF5F0"
      />

      {/* buste du client, assis derrière la table */}
      <path
        d="M78 322 C78 254 100 228 130 228 L148 228 C178 228 200 254 200 322 Z"
        fill="#F4521E"
        stroke={INK}
        strokeWidth={4}
      />
      <circle cx={139} cy={182} r={36} fill={SKIN} stroke={INK} strokeWidth={4} />
      <path
        d="M103 180 C101 146 118 122 139 122 C160 122 177 146 175 180 C175 167 160 155 139 155 C118 155 103 167 103 180 Z"
        fill={INK}
      />
      <circle cx={127} cy={185} r={3.5} fill={INK} />
      <circle cx={151} cy={185} r={3.5} fill={INK} />
      <path d="M122 200 Q139 212 156 200" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />

      {/* bras + téléphone brandi vers le QR de table */}
      <path d="M186 258 C 214 232 238 214 258 200" stroke={SKIN} strokeWidth={17} fill="none" strokeLinecap="round" />
      <rect x={252} y={140} width={54} height={92} rx={10} fill={INK} transform="rotate(-8 279 186)" />
      <rect x={257} y={148} width={44} height={76} rx={5} fill={SCREEN_BG} transform="rotate(-8 279 186)" />
      <g transform="rotate(-8 279 186)">
        <path d="M264 158 h6 v6" stroke="#1A5C2A" strokeWidth={2.5} fill="none" />
        <path d="M292 158 h-6 v6" stroke="#1A5C2A" strokeWidth={2.5} fill="none" />
        <path d="M264 204 h6 v-6" stroke="#1A5C2A" strokeWidth={2.5} fill="none" />
        <path d="M292 204 h-6 v-6" stroke="#1A5C2A" strokeWidth={2.5} fill="none" />
      </g>
      <Sparkle cx={312} cy={150} size={16} />
      <Sparkle cx={326} cy={176} size={10} color="#F4521E" />

      {/* table */}
      <ellipse cx={270} cy={320} rx={190} ry={50} fill={WOOD} stroke={INK} strokeWidth={4} />

      {/* assiette + riz */}
      <circle cx={210} cy={308} r={40} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <ellipse cx={210} cy={302} rx={27} ry={17} fill={RICE} stroke={INK} strokeWidth={2.5} />
      <path d="M196 298 q8 -6 16 0" stroke="#B9791F" strokeWidth={2} fill="none" strokeLinecap="round" />
      <path d="M200 308 q10 -6 18 2" stroke="#B9791F" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Steam x={200} />
      <Steam x={222} />

      {/* présentoir QR sur la table */}
      <rect x={340} y={272} width={82} height={92} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <rect
            key={`qr-${row}-${col}`}
            x={352 + col * 14}
            y={284 + row * 14}
            width={10}
            height={10}
            fill={(row * 3 + col * 2) % 3 === 0 ? INK : 'transparent'}
          />
        )),
      )}
      <rect x={340} y={352} width={82} height={12} fill="#1A5C2A" />
    </svg>
  );
}

export function DashboardIllustration({ className }: { className?: string }) {
  const statuses = ['#9E9E9E', '#F57C00', '#388E3C', '#1A5C2A', '#388E3C', '#9E9E9E'];
  return (
    <svg viewBox="0 0 260 240" className={className} role="img" aria-hidden="true">
      <path
        d="M130 16 C205 10 248 60 250 125 C252 190 206 228 130 232 C54 228 8 190 10 125 C12 60 55 10 130 16 Z"
        fill="#EEF5F0"
      />
      {/* pied de l'écran */}
      <rect x={122} y={168} width={16} height={28} fill={INK} />
      <rect x={96} y={192} width={68} height={10} rx={5} fill={INK} />

      {/* écran */}
      <rect x={40} y={48} width={180} height={126} rx={12} fill={INK} />
      <rect x={50} y={58} width={160} height={106} rx={6} fill="#FFFFFF" />

      {/* mini graphique */}
      <g>
        {[26, 42, 34, 50].map((h, i) => (
          <rect key={i} x={60 + i * 20} y={128 - h} width={14} height={h} rx={3} fill={i % 2 === 0 ? '#1A5C2A' : '#F4521E'} />
        ))}
      </g>

      {/* grille de statuts de tables */}
      <g>
        {statuses.map((color, i) => (
          <rect
            key={i}
            x={150 + (i % 2) * 26}
            y={64 + Math.floor(i / 2) * 26}
            width={20}
            height={20}
            rx={5}
            fill={color}
            stroke={INK}
            strokeWidth={1.5}
          />
        ))}
      </g>

      <Sparkle cx={212} cy={50} size={14} color="#F4521E" />
    </svg>
  );
}
