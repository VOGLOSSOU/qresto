export function AuthIntro({ registration }: { registration: boolean }) {
  return <aside className="qr-auth-intro">
    <span className="qr-page-eyebrow">LE SERVICE, BIEN ORGANISÉ</span>
    <h2>{registration ? <>Votre restaurant.<br />Votre équipe.<br /><em>Un même espace.</em></> : <>Le plaisir de servir.<br /><em>L’esprit tranquille.</em></>}</h2>
    <p>{registration ? 'Préparez votre carte, vos tables et les accès de votre équipe. Votre prochain service commence ici.' : 'Retrouvez votre espace pour préparer les commandes, accompagner vos clients ou gérer votre restaurant.'}</p>
    <div className="qr-auth-preview" aria-hidden="true">
      <div className="qr-auth-preview-top"><span>Un service qui se coordonne</span><i /></div>
      <div className="qr-auth-flow"><span>01<small>Le client<br /><b>commande</b></small></span><span>02<small>La cuisine<br /><b>prépare</b></small></span><span>03<small>La salle<br /><b>accompagne</b></small></span></div>
      <div className="qr-auth-preview-bottom"><span>Une table, une note commune.</span><span>✓</span></div>
    </div>
    <p className="qr-auth-help">{registration ? 'Les clients scannent un QR code à leur table. Aucun compte ni application à installer pour eux.' : 'Vous êtes à table ? Scannez le QR code du restaurant pour ouvrir le menu, sans vous connecter.'}</p>
  </aside>;
}
