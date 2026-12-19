import { Navigate } from 'react-router-dom';
import { JunaLogo, LinkButton } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { getDefaultRouteForRole } from '@/features/auth/roles';

const STEPS = [
  {
    title: 'Le client scanne',
    description:
      "À table, un QR code personnel ouvre directement votre menu dans le navigateur. Rien à installer, rien à créer comme compte.",
  },
  {
    title: 'Il commande en direct',
    description:
      'Il compose son panier, envoie sa commande en cuisine, et peut en renvoyer d\'autres au fil du repas sur la même note.',
  },
  {
    title: 'Il paie comme il veut',
    description:
      'Mobile Money (MTN, Moov, Celtiis) depuis son téléphone, ou en caisse auprès de votre serveur. Le reçu est automatique.',
  },
  {
    title: 'Vous suivez tout en direct',
    description:
      'Tables, commandes, cuisine et encaissements se mettent à jour en temps réel sur votre tableau de bord.',
  },
];

const FEATURES = [
  {
    title: 'Aucune application pour vos clients',
    description: 'Le menu s\'ouvre dans n\'importe quel navigateur, en quelques secondes.',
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
    description: 'Un code par table, généré et exportable en un clic, à poser dès aujourd\'hui.',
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

function StepNumber({ index }: { index: number }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-title-large font-bold text-text-on-primary">
      {index + 1}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className="h-5 w-5 shrink-0 text-primary"
      aria-hidden="true"
    >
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
    <div className="min-h-screen bg-background">
      <header className="border-b border-divider bg-surface">
        <div className="mx-auto flex max-w-content items-center justify-between px-lg py-md">
          <JunaLogo size={36} showWordmark />
          <nav className="flex items-center gap-sm">
            <LinkButton to="/login" variant="ghost" size="md">
              Se connecter
            </LinkButton>
            <LinkButton to="/inscription" variant="primary" size="md">
              S&apos;inscrire
            </LinkButton>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-content px-lg py-xxxl text-center">
          <span className="inline-block rounded-full bg-primary-surface px-lg py-xs text-label-large text-primary">
            Fait pour les restaurants, maquis et bars du Bénin
          </span>
          <h1 className="mt-lg text-display-large text-text-primary sm:text-[40px] sm:leading-tight">
            La commande à table, sans attente et sans erreur
          </h1>
          <p className="mx-auto mt-lg max-w-[640px] text-body-large text-text-secondary">
            Vos clients scannent, commandent et paient depuis leur téléphone. Vous suivez les
            tables, la cuisine et les encaissements en temps réel, depuis un seul écran.
          </p>
          <div className="mt-xl flex flex-col items-center justify-center gap-sm sm:flex-row">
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
        </section>

        <section className="border-y border-divider bg-surface py-xxxl">
          <div className="mx-auto max-w-content px-lg">
            <h2 className="text-center text-headline-large text-text-primary">
              Comment ça marche
            </h2>
            <div className="mt-xl grid grid-cols-1 gap-lg sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <div key={step.title} className="flex flex-col items-start gap-md">
                  <StepNumber index={index} />
                  <h3 className="text-title-large text-text-primary">{step.title}</h3>
                  <p className="text-body-medium text-text-secondary">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-content px-lg py-xxxl">
          <h2 className="text-center text-headline-large text-text-primary">
            Tout ce qu&apos;il faut pour servir plus vite
          </h2>
          <div className="mt-xl grid grid-cols-1 gap-lg sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-lg border border-border bg-surface p-lg shadow-sm"
              >
                <div className="flex items-start gap-sm">
                  <CheckIcon />
                  <div>
                    <h3 className="text-title-medium text-text-primary">{feature.title}</h3>
                    <p className="mt-xs text-body-medium text-text-secondary">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-primary py-xxxl">
          <div className="mx-auto max-w-content px-lg text-center">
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
          </div>
        </section>
      </main>

      <footer className="border-t border-divider bg-surface py-lg">
        <div className="mx-auto flex max-w-content flex-col items-center justify-between gap-sm px-lg text-body-small text-text-secondary sm:flex-row">
          <JunaLogo size={24} showWordmark />
          <p>&copy; {new Date().getFullYear()} Juna QResto. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
