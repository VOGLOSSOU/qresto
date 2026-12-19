import { Navigate } from 'react-router-dom';
import { MarketingShell } from '@/components/layout/MarketingShell';
import { LinkButton } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { getDefaultRouteForRole } from '@/features/auth/roles';
import {
  CustomerBust,
  DashboardIllustration,
  HeroIllustration,
  OrderScreen,
  PayScreen,
  ScanScreen,
} from './illustrations';
import { Marquee } from './Marquee';
import { Reveal } from './Reveal';

const STEPS = [
  {
    title: 'Le client scanne',
    description:
      "À table, un QR code personnel ouvre directement votre menu dans le navigateur. Rien à installer, rien à créer comme compte.",
    illustration: <CustomerBust screen={<ScanScreen />} />,
  },
  {
    title: 'Il commande en direct',
    description:
      "Il compose son panier, envoie sa commande en cuisine, et peut en renvoyer d'autres au fil du repas sur la même note.",
    illustration: <CustomerBust screen={<OrderScreen />} />,
  },
  {
    title: 'Il paie comme il veut',
    description:
      'Mobile Money (MTN, Moov, Celtiis) depuis son téléphone, ou en caisse auprès de votre serveur. Le reçu est automatique.',
    illustration: <CustomerBust screen={<PayScreen />} />,
  },
  {
    title: 'Vous suivez tout en direct',
    description:
      'Tables, commandes, cuisine et encaissements se mettent à jour en temps réel sur votre tableau de bord.',
    illustration: <DashboardIllustration />,
  },
];

const FEATURES = [
  {
    title: 'Aucune application pour vos clients',
    description: "Le menu s'ouvre dans n'importe quel navigateur, en quelques secondes.",
  },
  {
    title: 'Mobile Money et caisse',
    description: 'Les trois opérateurs béninois, plus le paiement classique en caisse.',
  },
  {
    title: 'Cuisine et salle synchronisées',
    description: 'Chaque commande passe automatiquement de la salle à la cuisine, sans papier.',
  },
  {
    title: 'QR codes prêts à imprimer',
    description: "Un code par table, généré et exportable en un clic, à poser dès aujourd'hui.",
  },
  {
    title: 'Encaissements en temps réel',
    description: 'Visualisez ce qui est encaissé, par quel moyen, table par table, pendant le service.',
  },
  {
    title: 'Votre équipe, vos accès',
    description: 'Comptes distincts pour la cuisine, la salle et la gérance, chacun avec son propre écran.',
  },
];

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 shrink-0 text-primary" aria-hidden="true">
      <path
        d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-3.5-3.5a1 1 0 1 1 1.4-1.4l2.8 2.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function LandingPage() {
  const { user, isLoading } = useAuth();

  if (!isLoading && user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return (
    <MarketingShell>
      <section className="mx-auto grid w-full max-w-content grid-cols-1 items-center gap-xl px-lg py-xxxl lg:grid-cols-2 lg:gap-xxxl">
        <Reveal className="text-center lg:text-left">
          <span className="inline-block rounded-full bg-primary-surface px-lg py-xs text-label-large text-primary">
            Fait pour les restaurants, maquis et bars du Bénin
          </span>
          <h1 className="mt-lg text-display-large text-text-primary sm:text-[44px] sm:leading-[1.15]">
            La commande à table, sans attente et sans erreur
          </h1>
          <p className="mx-auto mt-lg max-w-[520px] text-body-large text-text-secondary lg:mx-0">
            Vos clients scannent, commandent et paient depuis leur téléphone. Vous suivez les
            tables, la cuisine et les encaissements en temps réel, depuis un seul écran.
          </p>
          <div className="mt-xl flex flex-col items-center justify-center gap-sm sm:flex-row lg:justify-start">
            <LinkButton to="/inscription" variant="primary" size="lg">
              Créer mon compte restaurant
            </LinkButton>
            <LinkButton to="/login" variant="outline" size="lg">
              J&apos;ai déjà un compte
            </LinkButton>
          </div>
          <p className="mt-md text-body-small text-text-secondary">
            Gratuit à l&apos;inscription. Aucune carte bancaire requise.
          </p>
        </Reveal>
        <Reveal delayMs={150} className="relative mx-auto w-full max-w-[440px]">
          <div className="ld-glow absolute inset-6 -z-10 rounded-full bg-primary-surface blur-2xl" />
          <HeroIllustration className="ld-float w-full" />
        </Reveal>
      </section>

      <div className="border-y border-divider bg-surface py-lg">
        <Marquee />
      </div>

      <section className="bg-surface py-xxxl">
        <div className="mx-auto max-w-content px-lg">
          <Reveal className="text-center">
            <h2 className="text-headline-large text-text-primary">Comment ça marche</h2>
          </Reveal>
          <div className="mt-xl grid grid-cols-1 gap-xl sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} delayMs={index * 120} className="flex flex-col items-center text-center">
                <div className="relative w-full max-w-[220px] transition-transform duration-300 hover:-translate-y-1">
                  {step.illustration}
                  <span className="absolute -left-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-title-medium font-bold text-text-on-primary shadow-sm">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-sm text-title-large text-text-primary">{step.title}</h3>
                <p className="mt-xs text-body-medium text-text-secondary">{step.description}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-content px-lg py-xxxl">
        <Reveal className="text-center">
          <h2 className="text-headline-large text-text-primary">
            Tout ce qu&apos;il faut pour servir plus vite
          </h2>
        </Reveal>
        <div className="mt-xl grid grid-cols-1 gap-lg sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delayMs={(index % 3) * 100}>
              <div className="h-full rounded-lg border border-border bg-surface p-lg shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                <div className="flex items-start gap-sm">
                  <CheckIcon />
                  <div>
                    <h3 className="text-title-medium text-text-primary">{feature.title}</h3>
                    <p className="mt-xs text-body-medium text-text-secondary">{feature.description}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden bg-primary py-xxxl">
        <div className="ld-float absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
        <div className="ld-float absolute -bottom-20 -right-10 h-72 w-72 rounded-full bg-white/5" style={{ animationDelay: '1.5s' }} />
        <Reveal className="relative mx-auto max-w-content px-lg text-center">
          <h2 className="text-headline-large text-text-on-primary">
            Prêt à moderniser le service de votre restaurant ?
          </h2>
          <p className="mx-auto mt-sm max-w-[520px] text-body-large text-text-on-primary/90">
            Créez votre compte en quelques minutes et imprimez vos premiers QR codes dès
            aujourd&apos;hui.
          </p>
          <div className="mt-lg">
            <LinkButton to="/inscription" variant="accent" size="lg">
              S&apos;inscrire gratuitement
            </LinkButton>
          </div>
        </Reveal>
      </section>
    </MarketingShell>
  );
}
