import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { JunaLogo } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { getDefaultRouteForRole } from '@/features/auth/roles';
import { Reveal } from './Reveal';
import { ProductCredit } from '@/components/layout/ProductFooter';
import './landing.css';

type IconName = 'arrow' | 'scan' | 'check' | 'phone' | 'chef' | 'tables' | 'chart' | 'plus' | 'menu' | 'close' | 'receipt' | 'spark' | 'clock' | 'shield';
const PATHS: Record<IconName, ReactNode> = {
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  scan: <><path d="M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m8 0h4a1 1 0 0 0 1-1v-4M3 12h18" /><rect x="7" y="7" width="3" height="3" rx=".5" /><path d="M14 7h3v3m-10 4v3h3m4-3h3v3h-3z" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  phone: <><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M10 18h4" /></>,
  chef: <><path d="M7 14v6h10v-6a5 5 0 0 0 1-10 6 6 0 0 0-12 0 5 5 0 0 0 1 10Zm0 3h10" /><path d="M10 11v3m4-3v3" /></>,
  tables: <><rect x="3" y="6" width="18" height="10" rx="2" /><path d="M6 16v5m12-5v5M7 3h10" /></>,
  chart: <><path d="M4 3v17h17M8 15v-4m5 4V7m5 8v-6" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  receipt: <><path d="m5 3 3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2V3Z" /><path d="M9 9h6m-6 4h6" /></>,
  spark: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" /><path d="m8 12 3 3 5-6" /></>,
};
function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>;
}
function StartLink({ children = 'Créer mon restaurant', light = false }: { children?: ReactNode; light?: boolean }) {
  return <Link className={`ql-button ${light ? 'ql-button-light' : 'ql-button-green'}`} to="/inscription">{children}<Icon name="arrow" /></Link>;
}
function DecorativeQr() {
  return <svg viewBox="0 0 76 76" aria-hidden="true" fill="currentColor">
    {[ [2, 2], [46, 2], [2, 46] ].map(([x,y]) => <g key={`${x}-${y}`}><rect x={x} y={y} width="26" height="26" rx="3" /><rect x={x+5} y={y+5} width="16" height="16" rx="1" fill="#fff" /><rect x={x+9} y={y+9} width="8" height="8" rx="1" /></g>)}
    <path d="M34 2h6v8h-6zm0 14h6v20h-6zM2 34h8v6H2zm14 0h12v6H16zm30 0h12v6H46zm18 0h8v12h-8zM34 46h6v12h-6zm12 0h12v6H46zm0 12h6v14h-6zm12-6h6v12h-6zm6 12h8v8h-8zm-30 0h6v8h-6z" />
  </svg>;
}
function PhonePreview() {
  return <div className="ql-phone" aria-hidden="true">
    <div className="ql-phone-time"><b>9:41</b><span>● ▰</span></div>
    <div className="ql-phone-location"><span className="ql-avatar">A</span><div><b>Chez Awa</b><small>Bienvenue à la table 08</small></div><Icon name="scan" /></div>
    <h3>Le plaisir commence<br />dans l’assiette.</h3>
    <div className="ql-phone-chips"><span>À la carte</span><span>Boissons</span><span>Desserts</span></div>
    <div className="ql-phone-dish"><img src="/marketing/riz-poulet.webp" width="420" height="280" alt="" fetchPriority="high" /><span>Le choix du chef</span></div>
    <div className="ql-phone-dish-name"><div><b>Poulet braisé & accompagnement</b><small>Généreux, comme on l’aime.</small></div><span className="ql-fake-add">+</span></div>
    <strong className="ql-phone-price">3 500 <small>FCFA</small></strong>
    <div className="ql-phone-second"><img src="/marketing/atassi-alloco.webp" width="70" height="70" alt="" /><div><b>Spécialité du jour</b><small>3 000 FCFA</small></div><span>+</span></div>
    <div className="ql-phone-cart"><span>Ma tournée <small>2 articles</small></span><b>6 500 FCFA <span>↗</span></b></div>
  </div>;
}
function HeroScene() {
  return <div className="ql-hero-scene">
    <div className="ql-scene-orbit ql-orbit-one" /><div className="ql-scene-orbit ql-orbit-two" />
    <div className="ql-scene-label"><span className="ql-dot" /> LE SERVICE EST LANCÉ</div>
    <div className="ql-hero-plate" aria-hidden="true"><img src="/marketing/atassi-alloco.webp" width="280" height="280" alt="" /><span>Bon appétit !</span></div>
    <div className="ql-phone-wrap"><PhonePreview /></div>
    <div className="ql-floating-order" aria-hidden="true"><span className="ql-notice-icon"><Icon name="chef" /></span><div><b>Une nouvelle tournée !</b><small>Table 08 · Direction la cuisine</small></div><span className="ql-notice-dot" /></div>
    <div className="ql-qr-stand" aria-hidden="true"><span>À votre table.</span><DecorativeQr /><b>Scannez. Savourez.</b><small>Juna QResto</small></div>
    <div className="ql-floating-ready" aria-hidden="true"><span><Icon name="check" /></span><div><b>C’est prêt à servir.</b><small>La salle est au courant.</small></div></div>
    <p className="ql-scene-caption">Illustration du parcours client</p>
  </div>;
}
const ROLES = [
  { id: 'client', icon: 'phone', title: 'Côté client', description: 'Commander à son rythme.' },
  { id: 'cuisine', icon: 'chef', title: 'Côté cuisine', description: 'Chaque tournée, au bon endroit.' },
  { id: 'salle', icon: 'tables', title: 'Côté salle', description: 'Le service, en un coup d’œil.' },
  { id: 'gerant', icon: 'chart', title: 'Côté gérant', description: 'Une vue claire sur l’activité.' },
] as const;
type DemoRole = typeof ROLES[number]['id'];
function DemoPanel({ role, onRoleChange }: { role: DemoRole; onRoleChange: (role: DemoRole) => void }) {
  return <div className="ql-demo-screen" key={role}>
    <div className="ql-demo-top"><div className="ql-window-dots"><i /><i /><i /></div><span>Chez Awa / {ROLES.find(item => item.id === role)?.title}</span><span className="ql-demo-live"><i /> Aperçu</span></div>
    {role === 'client' && <div className="ql-demo-client"><div className="ql-demo-intro"><span className="ql-eyebrow">TABLE 08 · À LA CARTE</span><h3>Une envie ?<br />À vous de choisir.</h3><p>Des plats aux boissons, chaque nouvelle tournée rejoint la même note.</p></div><div className="ql-demo-menu">{[{ image: 'riz-poulet', name: 'Poulet braisé & accompagnement', price: '3 500' },{ image: 'atassi-alloco', name: 'Spécialité du jour', price: '3 000' }].map(dish => <div className="ql-demo-dish" key={dish.name}><img src={`/marketing/${dish.image}.webp`} alt={dish.name} width="90" height="90" loading="lazy" /><div><b>{dish.name}</b><span>{dish.price} FCFA</span></div><span className="ql-demo-quantity">1</span></div>)}<div className="ql-demo-total"><span>Ma tournée</span><b>6 500 FCFA</b></div><button className="ql-button ql-button-green" onClick={() => onRoleChange('cuisine')}>Simuler l’envoi en cuisine<Icon name="arrow" /></button></div></div>}
    {role === 'cuisine' && <div className="ql-demo-kitchen"><div className="ql-demo-heading"><div><span className="ql-eyebrow">LE COUP DE FEU, BIEN ORGANISÉ</span><h3>Tout le monde sait quoi préparer.</h3></div><Icon name="chef" /></div><div className="ql-ticket-columns">{[{label:'Nouvelles', tone:'orange', table:'08',time:'À l’instant',items:['1 × Poulet braisé & accompagnement','1 × Spécialité du jour']},{label:'En préparation',tone:'yellow',table:'03',time:'Il y a 4 min',items:['2 × Poulet braisé','2 × Accompagnement']},{label:'Prêtes',tone:'green',table:'12',time:'À servir',items:['1 × Riz au gras','1 × Alloco']}].map((ticket,index) => <div className="ql-ticket-column" key={ticket.label}><span><i className={`ql-state-dot ql-state-${ticket.tone}`} />{ticket.label}<b>1</b></span><div className={`ql-ticket ${index === 0 ? 'ql-ticket-new' : ''}`}><small>CMD-0{24-index}</small><h4>Table {ticket.table}</h4><em>{ticket.time}</em><hr />{ticket.items.map(item => <p key={item}>{item}</p>)}{index === 0 && <div className="ql-ticket-note">Sans piment, s’il vous plaît.</div>}</div></div>)}</div><button className="ql-demo-next" onClick={() => onRoleChange('salle')}>Et du côté de la salle ?<Icon name="arrow" /></button></div>}
    {role === 'salle' && <div className="ql-demo-room"><div className="ql-demo-heading"><div><span className="ql-eyebrow">LA BONNE INFO, AU BON MOMENT</span><h3>Une salle qui se lit en un regard.</h3></div><span className="ql-badge">6 tables</span></div><div className="ql-room-grid">{[{n:'01',s:'Libre',tone:'free'},{n:'03',s:'En préparation',tone:'busy'},{n:'05',s:'Libre',tone:'free'},{n:'08',s:'Addition demandée',tone:'bill'},{n:'10',s:'Payée',tone:'paid'},{n:'12',s:'À servir',tone:'busy'}].map(table => <div className={`ql-room-table ql-room-${table.tone}`} key={table.n}><Icon name="tables" /><b>{table.n}</b><small>{table.s}</small></div>)}</div><div className="ql-demo-room-note"><Icon name="receipt" /><span><b>Table 08 demande l’addition.</b> Le serveur peut encaisser en caisse, puis libérer la table.</span></div></div>}
    {role === 'gerant' && <div className="ql-demo-management"><div className="ql-demo-heading"><div><span className="ql-eyebrow">VOTRE RESTAURANT, BIEN EN MAIN</span><h3>Le menu et l’équipe, à votre main.</h3></div><Icon name="chart" /></div><div className="ql-management-grid"><div className="ql-management-menu"><h4>Votre carte</h4>{[{name:'Poulet braisé & accompagnement',price:'3 500 FCFA',on:true},{name:'Spécialité du jour',price:'3 000 FCFA',on:true},{name:'Poulet braisé',price:'4 000 FCFA',on:false}].map(dish => <div key={dish.name}><span><b>{dish.name}</b><small>{dish.price}</small></span><span className={dish.on ? 'ql-available' : 'ql-sold-out'}>{dish.on ? 'Disponible' : 'Épuisé'}</span></div>)}</div><div className="ql-management-side"><Icon name="shield" /><h4>À chaque rôle<br />son espace.</h4><p>Cuisine, salle et gérance : des accès distincts pour votre équipe.</p><div className="ql-staff-avatars"><span>A</span><span>K</span><span>M</span><i>Votre équipe</i></div></div></div></div>}
    <p className="ql-demo-caption">Données illustratives. Cet aperçu ne crée aucune commande.</p>
  </div>;
}
const FAQ = [
  ['Mes clients doivent-ils télécharger une application ?', 'Non. Le QR code ouvre le menu dans le navigateur de leur téléphone. Ils peuvent consulter la carte, commander et payer sans installer d’application ni créer de compte.'],
  ['Plusieurs personnes peuvent-elles commander à la même table ?', 'Oui. Chaque convive conserve son propre panier sur son téléphone. Les tournées envoyées sont réunies sur une note commune à la table. Le règlement porte actuellement sur la totalité de cette note, sans partage du paiement par convive.'],
  ['Peut-on toujours payer en espèces ou par carte ?', 'Oui. Le client peut demander à payer en caisse. Votre personnel confirme alors le règlement en espèces ou par TPE dans son espace. Le paiement Mobile Money via FeexPay reste une autre possibilité.'],
  ['Faut-il acheter du matériel particulier ?', 'Les clients utilisent leur téléphone. Pour l’équipe, les espaces web s’ouvrent sur un téléphone, une tablette ou un ordinateur connecté à Internet. Les QR codes de vos tables peuvent être imprimés depuis votre espace.'],
  ['Puis-je modifier ma carte pendant le service ?', 'Oui. Vous pouvez modifier vos plats et leurs prix, organiser vos catégories et signaler un plat épuisé. Les plats épuisés restent visibles dans le menu, mais ne peuvent plus être commandés.'],
  ['Comment mettre mon restaurant en place ?', 'Créez votre compte restaurant, ajoutez vos catégories et vos plats, puis vos tables et les comptes de votre équipe. Imprimez les QR codes et placez-les sur les tables. Chaque membre du personnel se connecte à son espace pour le service.'],
];
function ScrollShowcase() {
  const [role, setRole] = useState<DemoRole>('client');
  const [pinned, setPinned] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const metrics = useRef({ top: 102, step: 600, enabled: false });

  useEffect(() => {
    const root = track.current;
    const content = stage.current;
    if (!root || !content || typeof window.matchMedia !== 'function') return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const updateRole = () => {
      frame = 0;
      const { top, step, enabled } = metrics.current;
      if (!enabled) return;
      const distance = top - root.getBoundingClientRect().top;
      if (distance < 0 || distance > step * 4 + content.offsetHeight) return;
      const index = Math.max(0, Math.min(3, Math.floor((distance + 1) / step)));
      setRole(ROLES[index].id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(updateRole);
    };
    const measure = () => {
      const header = document.querySelector('.ql-header')?.getBoundingClientRect().height ?? 86;
      const top = header + 16;
      const step = Math.max(420, window.innerHeight * .7);
      const enabled = !motion.matches && content.offsetHeight <= window.innerHeight - top - 16;
      metrics.current = { top, step, enabled };
      root.style.setProperty('--ql-story-top', `${top}px`);
      root.style.setProperty('--ql-story-distance', `${step * 4}px`);
      root.style.setProperty('--ql-story-height', `${content.offsetHeight}px`);
      setPinned(enabled);
      onScroll();
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(content);
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    motion.addEventListener('change', measure);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll);
      motion.removeEventListener('change', measure);
    };
  }, []);

  const selectRole = (next: DemoRole) => {
    setRole(next);
    const { enabled, top, step } = metrics.current;
    if (enabled && track.current) {
      const start = window.scrollY + track.current.getBoundingClientRect().top - top;
      window.scrollTo({ top: start + ROLES.findIndex(item => item.id === next) * step + 2, behavior: 'instant' });
    }
  };

  return <div ref={track} className={`ql-story-track${pinned ? ' ql-story-pinned' : ''}`}>
    <div ref={stage} className="ql-story-stage">
      <div className="ql-story-guide">
        <span>{pinned ? 'Défilez pour explorer' : 'Découvrez les quatre espaces'} <span aria-hidden="true">↓</span></span>
        <span className="ql-story-count">0{ROLES.findIndex(item => item.id === role) + 1} / 04</span>
        <a href="#demarrer">Passer à la suite <span aria-hidden="true">↗</span></a>
      </div>
      <div className="ql-showcase-layout">
        <div className="ql-role-tabs" role="tablist" aria-label="Espaces du restaurant">
          {ROLES.map((item, index) => <button key={item.id} role="tab" id={`tab-${item.id}`} aria-selected={role === item.id} aria-controls="restaurant-preview" tabIndex={role === item.id ? 0 : -1} onClick={() => selectRole(item.id)} onKeyDown={event => {
            if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? ROLES.length - 1 : (index + (['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1) + ROLES.length) % ROLES.length;
            selectRole(ROLES[next].id);
            document.getElementById(`tab-${ROLES[next].id}`)?.focus({ preventScroll: true });
          }}><span className="ql-role-icon"><Icon name={item.icon} /></span><span><b>{item.title}</b><small>{item.description}</small></span><Icon name="arrow" /></button>)}
        </div>
        <div id="restaurant-preview" role="tabpanel" aria-labelledby={`tab-${role}`} tabIndex={0} className="ql-preview ql-story-panels">
          {ROLES.map(item => <div key={item.id} className={`ql-story-panel${role === item.id ? ' ql-story-panel-active' : ''}`} aria-hidden={role !== item.id} inert={role !== item.id}>
            <DemoPanel role={item.id} onRoleChange={selectRole} />
          </div>)}
        </div>
      </div>
    </div>
  </div>;
}

function LandingContent() {
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { const total = document.documentElement.scrollHeight - window.innerHeight; if (progress.current) progress.current.style.transform = `scaleX(${total > 0 ? window.scrollY / total : 0})`; }); };
    window.addEventListener('scroll', update, { passive: true }); update();
    return () => { window.removeEventListener('scroll', update); cancelAnimationFrame(frame); };
  }, []);
  return <div className="qr-landing">
    <a className="ql-skip" href="#contenu">Aller au contenu</a><div className="ql-scroll-progress" ref={progress} aria-hidden="true" />
    <header className="ql-header"><div className="ql-container ql-header-inner"><Link to="/" aria-label="Accueil Juna QResto"><JunaLogo size={34} showWordmark /></Link><nav className="ql-desktop-nav" aria-label="Navigation principale"><a href="#concept">Le concept</a><a href="#espaces">Les espaces</a><a href="#demarrer">Comment démarrer</a></nav><div className="ql-nav-actions"><Link to="/login" className="ql-login">Se connecter<Icon name="arrow" /></Link><Link to="/inscription" className="ql-nav-cta">Commencer<Icon name="arrow" /></Link><button className="ql-menu-toggle" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menuOpen} aria-controls="landing-mobile-nav" onClick={() => setMenuOpen(!menuOpen)} onKeyDown={event => { if (event.key === 'Escape') setMenuOpen(false); }}><Icon name={menuOpen ? 'close' : 'menu'} /></button></div></div>{menuOpen && <nav id="landing-mobile-nav" className="ql-mobile-nav" aria-label="Navigation mobile">{[['#concept','Le concept'],['#espaces','Les espaces'],['#demarrer','Comment démarrer'],['#questions','Vos questions']].map(([href,label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}<Icon name="arrow" /></a>)}<Link to="/login">Se connecter</Link></nav>}</header>
    <main id="contenu">
      <section className="ql-hero ql-container"><div className="ql-hero-copy"><div className="ql-eyebrow ql-hero-eyebrow"><span className="ql-dot" />LE SERVICE A DE NOUVELLES HABITUDES</div><h1>La commande<br />à table.<br /><span>Tout simplement.<svg viewBox="0 0 500 22" preserveAspectRatio="none" aria-hidden="true"><path d="M4 15Q220-4 494 13M70 20Q290 5 453 18" /></svg></span></h1><p className="ql-hero-lead">Moins d’allers-retours.<br />Plus de temps pour vos clients.</p><p className="ql-hero-description">Un QR code relie votre carte, votre cuisine et votre salle. Vos clients commandent et règlent leur note depuis leur téléphone. Votre équipe garde le fil du service.</p><div className="ql-hero-actions"><StartLink /><a className="ql-text-link" href="#espaces"><span className="ql-play">▶</span>Découvrir les espaces</a></div><div className="ql-hero-reassurance"><span><Icon name="check" />Sans application côté client</span><span><Icon name="check" />Inscription sans carte bancaire</span></div></div><HeroScene /></section>
      <div className="ql-proof-strip"><div className="ql-container">{[{icon:'scan',text:'Un QR par table'},{icon:'receipt',text:'Une note partagée'},{icon:'chef',text:'Une équipe synchronisée'},{icon:'phone',text:'Mobile Money & caisse'}].map(item => <span key={item.text}><Icon name={item.icon as IconName} />{item.text}</span>)}</div></div>
      <section className="ql-section ql-container ql-concept" id="concept"><Reveal><span className="ql-eyebrow">LE GOÛT DES CHOSES SIMPLES</span><h2>Votre cuisine fait le reste.<br /><span>On fait circuler l’info.</span></h2></Reveal><Reveal delayMs={100}><p className="ql-section-description">Une boisson en plus. Une table qui attend. Une addition à encaisser. Juna QResto fait le lien entre ces moments pour que chacun sache où en est le service.</p></Reveal><div className="ql-benefit-grid">{[{icon:'phone',n:'01',title:'Le client prend son temps.',text:'Il parcourt votre carte, choisit ses plats et envoie ses envies au fil du repas. Sans chercher à attirer l’attention du serveur.',detail:'Un menu à portée de main',tone:'peach'},{icon:'chef',n:'02',title:'La cuisine garde le rythme.',text:'Les tournées arrivent avec leur table, les quantités et la note du client. L’équipe suit ce qui est nouveau, en préparation ou prêt.',detail:'Des commandes bien organisées',tone:'green'},{icon:'tables',n:'03',title:'La salle garde le contact.',text:'Votre personnel voit les plats prêts, les demandes d’addition et les tables payées. La technologie accompagne le service, l’accueil reste humain.',detail:'Le bon geste, au bon moment',tone:'cream'}].map((item,i) => <Reveal delayMs={i*90} key={item.n}><article className={`ql-benefit ql-benefit-${item.tone}`}><div className="ql-benefit-top"><Icon name={item.icon as IconName} /><span>{item.n}</span></div><h3>{item.title}</h3><p>{item.text}</p><div className="ql-benefit-foot">{item.detail}<Icon name="arrow" /></div></article></Reveal>)}</div></section>
      <section className="ql-section ql-showcase" id="espaces"><div className="ql-container"><Reveal className="ql-section-heading"><div><span className="ql-eyebrow">CHACUN SON ESPACE. TOUS LE MÊME SERVICE.</span><h2>De la première envie<br /><span>à la dernière addition.</span></h2></div><p>Explorez les quatre côtés de votre restaurant.<br />Une seule tournée, toute une équipe connectée.</p></Reveal><ScrollShowcase /></div></section>
      <section className="ql-section ql-container" id="demarrer"><Reveal className="ql-section-heading"><div><span className="ql-eyebrow">DE VOTRE CARTE À VOS PREMIÈRES TOURNÉES</span><h2>Votre prochain service<br /><span>se prépare ici.</span></h2></div><p>Pas besoin de changer votre restaurant.<br />Commencez par organiser ce qui fait déjà sa force.</p></Reveal><div className="ql-setup-grid">{[{icon:'tables',title:'Créez votre espace',text:'Inscrivez votre restaurant et accédez à votre espace de gestion.'},{icon:'plus',title:'Composez votre carte',text:'Ajoutez vos catégories, vos plats, leurs photos et leurs prix.'},{icon:'scan',title:'Posez vos QR codes',text:'Créez vos tables, puis imprimez leurs QR codes depuis votre espace.'},{icon:'spark',title:'Lancez le service',text:'Donnez leurs accès à la cuisine et à la salle. Vos clients peuvent commander.'}].map((step,index) => <Reveal delayMs={index*90} key={step.title}><article className="ql-setup-step"><div className="ql-setup-number"><span>0{index+1}</span><Icon name={step.icon as IconName} /></div><h3>{step.title}</h3><p>{step.text}</p></article></Reveal>)}</div></section>
      <section className="ql-section ql-container ql-payments"><Reveal className="ql-payment-visual"><div className="ql-payment-orbit" /><div className="ql-receipt-preview" aria-hidden="true"><div className="ql-receipt-check"><Icon name="check" /></div><span>CHEZ AWA · TABLE 08</span><h3>Une bonne fin<br />de repas.</h3><div className="ql-receipt-lines"><p><span>2 × Poulet braisé & accompagnement</span><b>7 000</b></p><p><span>1 × Accompagnement</span><b>1 000</b></p><p><span>Pourboire</span><b>500</b></p></div><div className="ql-receipt-total"><span>Total réglé</span><b>8 500 <small>FCFA</small></b></div><div className="ql-receipt-bottom"><Icon name="receipt" /><span>Reçu numérique disponible</span></div></div><span className="ql-payment-visual-label">Exemple de reçu</span><div className="ql-payment-notice"><Icon name="shield" /><div><b>Chacun son choix.</b><small>Mobile Money ou règlement en caisse.</small></div></div></Reveal><Reveal className="ql-payment-copy" delayMs={100}><span className="ql-eyebrow">L’ADDITION, SANS COMPLICATION</span><h2>Le dernier geste<br /><span>doit rester simple.</span></h2><p>Le client règle la note de sa table par Mobile Money, ou demande à payer en caisse. Le reçu numérique est disponible après confirmation du paiement.</p><div className="ql-operator-list"><span className="ql-operator-mtn">MTN <b>MoMo</b></span><span className="ql-operator-moov">Moov <b>Money</b></span><span className="ql-operator-celtiis">Celtiis <b>Cash</b></span></div><p className="ql-payment-provider">Paiements Mobile Money via <strong>FeexPay</strong></p><ul className="ql-payment-points"><li><Icon name="check" />Pourboire facultatif, choisi par le client.</li><li><Icon name="check" />Espèces ou TPE enregistrés par votre personnel.</li><li><Icon name="check" />Une vue distincte des encaissements Mobile Money et caisse.</li></ul></Reveal></section>
      <section className="ql-section ql-container ql-features"><Reveal className="ql-section-heading"><div><span className="ql-eyebrow">LES DÉTAILS QUI FONT LE SERVICE</span><h2>Pensé pour votre quotidien.<br /><span>Pas seulement pour le menu.</span></h2></div></Reveal><div className="ql-feature-grid">{[{icon:'receipt',title:'Une note commune',text:'Plusieurs convives, plusieurs tournées, une addition à la fin du repas.'},{icon:'chef',title:'Les notes en cuisine',text:'Une précision accompagne la tournée : sans piment, sauce à part…'},{icon:'shield',title:'Des accès par rôle',text:'La cuisine prépare, la salle sert et encaisse, le gérant supervise.'},{icon:'phone',title:'Vos écrans habituels',text:'Une interface web sur téléphone, tablette ou ordinateur connecté.'},{icon:'scan',title:'Vos QR à imprimer',text:'Retrouvez les codes de vos tables, prêts à télécharger et à imprimer.'},{icon:'chart',title:'Des encaissements lisibles',text:'Consultez les règlements du jour et leur canal depuis votre espace.'}].map((feature,index) => <Reveal key={feature.title} delayMs={(index%3)*70}><article><span className="ql-feature-icon"><Icon name={feature.icon as IconName} /></span><h3>{feature.title}</h3><p>{feature.text}</p></article></Reveal>)}</div><div className="ql-audience"><span>À chaque lieu son ambiance.</span><div><span>Restaurants</span><span>Maquis</span><span>Bars</span><span>Terrasses</span></div></div></section>
      <section className="ql-section ql-faq" id="questions"><div className="ql-container ql-faq-layout"><Reveal><span className="ql-eyebrow">ON VOUS RÉPOND</span><h2>Une question<br /><span>avant de servir ?</span></h2><p>Le fonctionnement de Juna QResto,<br />en toute simplicité.</p><span className="ql-faq-decoration" aria-hidden="true">?</span></Reveal><div className="ql-faq-list">{FAQ.map(([question,answer],index) => <Reveal key={question} delayMs={index*35}><details><summary>{question}<Icon name="plus" /></summary><p>{answer}</p></details></Reveal>)}</div></div></section>
      <section className="ql-container ql-final-section"><Reveal><div className="ql-final-cta"><div><span className="ql-eyebrow">À VOUS DE JOUER</span><h2>Votre table est prête.<br />Et votre prochain service ?</h2><p>Votre carte, votre équipe et votre accueil.<br />Avec un peu plus de fluidité entre les trois.</p><StartLink light>Commencer avec Juna QResto</StartLink><small>Créez votre compte restaurant pour configurer votre espace.</small></div><div className="ql-final-art" aria-hidden="true"><div className="ql-final-ring" /><div className="ql-final-qr"><Icon name="scan" /><DecorativeQr /><span>LE PLAISIR DE RECEVOIR.</span></div></div></div></Reveal></section>
    </main>
    <footer className="ql-footer ql-container"><div className="ql-footer-top"><div><Link to="/" aria-label="Accueil Juna QResto"><JunaLogo size={38} showWordmark /></Link><p>Le service connecté.<br />L’accueil, toujours humain.</p></div><div><span>Découvrir</span><a href="#concept">Le concept</a><a href="#espaces">Les espaces</a><a href="#questions">Vos questions</a></div><div><span>Votre restaurant</span><Link to="/inscription">Créer mon compte</Link><Link to="/login">Se connecter</Link><a href="https://junaeats.com">Découvrir Juna Eats<Icon name="arrow" /></a></div></div><div className="ql-footer-bottom"><span>© {new Date().getFullYear()} Juna QResto</span><span><ProductCredit /><i />Pensé pour les restaurants d’ici.</span><a href="#contenu">Retour en haut ↑</a></div></footer>
  </div>;
}
export function LandingPage() {
  const { user, isLoading } = useAuth();
  if (!isLoading && user) return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  return <LandingContent />;
}
