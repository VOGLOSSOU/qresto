interface MarqueeItem {
  label: string;
  icon: 'phone' | 'qr' | 'clock' | 'store' | 'cash' | 'tip';
}

const ITEMS: MarqueeItem[] = [
  { label: 'MTN MoMo', icon: 'phone' },
  { label: 'Moov Money', icon: 'phone' },
  { label: 'Celtiis Cash', icon: 'phone' },
  { label: 'Paiement en caisse', icon: 'cash' },
  { label: 'QR code par table', icon: 'qr' },
  { label: 'Mises à jour en temps réel', icon: 'clock' },
  { label: 'Multi-restaurant', icon: 'store' },
  { label: 'Pourboire en un geste', icon: 'tip' },
];

function MarqueeIcon({ icon }: { icon: MarqueeItem['icon'] }) {
  const common = { viewBox: '0 0 24 24', className: 'h-5 w-5', 'aria-hidden': true as const };
  switch (icon) {
    case 'phone':
      return (
        <svg {...common}>
          <rect x={7} y={2} width={10} height={20} rx={2.5} fill="none" stroke="currentColor" strokeWidth={2} />
          <circle cx={12} cy={18} r={1.2} fill="currentColor" />
        </svg>
      );
    case 'qr':
      return (
        <svg {...common}>
          <rect x={3} y={3} width={7} height={7} rx={1} fill="currentColor" />
          <rect x={14} y={3} width={7} height={7} rx={1} fill="currentColor" />
          <rect x={3} y={14} width={7} height={7} rx={1} fill="currentColor" />
          <rect x={14} y={14} width={3} height={3} fill="currentColor" />
          <rect x={18} y={18} width={3} height={3} fill="currentColor" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx={12} cy={12} r={9} fill="none" stroke="currentColor" strokeWidth={2} />
          <path d="M12 7v5l4 2" stroke="currentColor" strokeWidth={2} fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'store':
      return (
        <svg {...common}>
          <path d="M4 10 L5 4 H19 L20 10" stroke="currentColor" strokeWidth={2} fill="none" strokeLinejoin="round" />
          <rect x={5} y={10} width={14} height={10} rx={1.5} fill="none" stroke="currentColor" strokeWidth={2} />
          <path d="M10 20v-5h4v5" stroke="currentColor" strokeWidth={2} fill="none" />
        </svg>
      );
    case 'cash':
      return (
        <svg {...common}>
          <rect x={2} y={6} width={20} height={12} rx={2} fill="none" stroke="currentColor" strokeWidth={2} />
          <circle cx={12} cy={12} r={3} fill="none" stroke="currentColor" strokeWidth={2} />
        </svg>
      );
    case 'tip':
      return (
        <svg {...common}>
          <circle cx={12} cy={12} r={9} fill="none" stroke="currentColor" strokeWidth={2} />
          <text x={12} y={16} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">
            %
          </text>
        </svg>
      );
    default:
      return null;
  }
}

function MarqueeChip({ item }: { item: MarqueeItem }) {
  return (
    <div className="flex shrink-0 items-center gap-sm rounded-full border border-border bg-surface px-lg py-sm shadow-sm">
      <span className="text-primary">
        <MarqueeIcon icon={item.icon} />
      </span>
      <span className="whitespace-nowrap text-label-large text-text-primary">{item.label}</span>
    </div>
  );
}

export function Marquee() {
  return (
    <div className="overflow-hidden" aria-hidden="true">
      <div className="ld-marquee-track flex w-max gap-sm">
        {[...ITEMS, ...ITEMS].map((item, index) => (
          <MarqueeChip key={`${item.label}-${index}`} item={item} />
        ))}
      </div>
    </div>
  );
}
