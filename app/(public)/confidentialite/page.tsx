export const metadata = { title: "Données personnelles" };

export default function Confidentialite() {
  return (
    <article className="prose-memoria mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1>Protection des données personnelles</h1>
      <p>
        Mémoria est conçu selon le principe de <strong>minimisation</strong> : le portail ne collecte que les données strictement nécessaires
        au suivi des partenariats de l&apos;Institut français du Togo, conformément à la <strong>loi n° 2019-014 du 29 octobre 2019 relative à la protection
        des données à caractère personnel</strong> (Togo) et, par cohérence avec le réseau des Instituts français, au RGPD.
      </p>
      <h2>Quelles données ?</h2>
      <ul>
        <li><strong>Participants aux événements</strong> : aucune donnée nominative. Seuls des chiffres agrégés sont enregistrés (total, jeunes de 15 à 35 ans, femmes).</li>
        <li><strong>Référents des communautés</strong> : nom, fonction et, au choix, un e-mail et/ou un téléphone professionnels. Enregistrés uniquement avec leur <strong>consentement explicite</strong>, horodaté, avec sa source.</li>
        <li><strong>Comptes utilisateurs</strong> : nom, e-mail, rôle. Mots de passe chiffrés (hachage), sessions de 8 heures.</li>
        <li><strong>Journal d&apos;audit</strong> : actions sensibles avec date, auteur et adresse IP <strong>tronquée</strong>.</li>
      </ul>
      <h2>Qui y accède ?</h2>
      <ul>
        <li>Les coordonnées des référents ne sont <strong>jamais publiées</strong> ni transmises à un service d&apos;IA. Elles sont visibles de l&apos;Institut et du responsable de la communauté concernée.</li>
        <li>Le registre des conventions est réservé aux administrateurs de l&apos;Institut ; chaque consultation est journalisée.</li>
        <li>Les fonctions d&apos;IA (Claude, Anthropic) ne reçoivent que des données d&apos;activité (titres, dates, chiffres agrégés, comptes rendus) ou le document de convention lu à la demande d&apos;un administrateur.</li>
      </ul>
      <h2>Durée de conservation</h2>
      <p>Coordonnées des référents : 2 ans à compter du consentement, puis revue ou effacement. Historique des événements : conservé comme archive de l&apos;Institut.</p>
      <h2>Vos droits</h2>
      <p>
        Accès, rectification, opposition et effacement : adressez-vous à l&apos;Institut français du Togo. L&apos;effacement d&apos;un référent est immédiat
        depuis l&apos;espace de gestion et tracé dans le journal. Vous pouvez également saisir l&apos;autorité de protection des données compétente au Togo.
      </p>
      <p><em>Prototype de démonstration : toutes les données affichées sont fictives.</em></p>
    </article>
  );
}
