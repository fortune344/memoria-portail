export const metadata = { title: "Données personnelles" };

export default function Confidentialite() {
  return (
    <article className="prose-memoria mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="kicker">Portail public · Mémoria</p>
      <h1 className="!mt-1 !text-[36px] sm:!text-[44px]">Protection des données personnelles</h1>
      <p>
        Mémoria est conçu selon le principe de <strong>minimisation</strong> : le portail ne collecte que les données strictement nécessaires
        au suivi des partenariats de l&apos;Institut français du Togo, conformément à la <strong>loi n° 2019-014 du 29 octobre 2019 relative à la protection
        des données à caractère personnel</strong> (Togo) et, par cohérence avec le réseau des Instituts français, au RGPD.
      </p>
      <h2>Quelles données ?</h2>
      <ul>
        <li><strong>Participants aux événements</strong> : aucune donnée nominative. Seuls des chiffres agrégés sont enregistrés (total, jeunes de 15 à 35 ans, femmes), déclarés par l&apos;organisateur ou mesurés par la <a href="#presence">présence anonyme par QR</a>.</li>
        <li><strong>Référents des communautés</strong> : nom, fonction et, au choix, un e-mail et/ou un téléphone professionnels. Enregistrés uniquement avec leur <strong>consentement explicite</strong>, horodaté, avec sa source.</li>
        <li><strong>Comptes utilisateurs</strong> : nom, e-mail, rôle. Mots de passe chiffrés (hachage), sessions de 8 heures. Pas d&apos;inscription libre : les comptes sont créés par l&apos;Institut, avec un mot de passe provisoire à changer dès la première connexion. Après 5 essais échoués en 10 minutes sur un même compte, la connexion est suspendue quelques minutes.</li>
        <li><strong>Journal d&apos;audit</strong> : actions sensibles avec date, auteur et adresse IP <strong>tronquée</strong>.</li>
      </ul>
      <h2 id="presence" className="scroll-mt-20">Présence anonyme par QR</h2>
      <p>
        Pendant un événement, les participants peuvent scanner un QR code pour signaler leur présence. La page qui s&apos;ouvre pose deux questions
        et n&apos;enregistre que les réponses, sans lien avec la personne.
      </p>
      <ul>
        <li><strong>Ce qui est enregistré</strong> : une tranche d&apos;âge (moins de 15 ans, 15–24, 25–35, plus de 35 ans), un genre (femme, homme, ou « je préfère ne pas le dire ») et l&apos;heure de la réponse.</li>
        <li><strong>Ce qui ne l&apos;est jamais</strong> : ni nom, ni e-mail, ni téléphone, ni adresse IP, ni identifiant de l&apos;appareil.</li>
        <li>
          <strong>Un seul cookie</strong>, strictement technique : il évite de compter deux fois le même téléphone pour le même événement. Il ne contient
          que la valeur « 1 », n&apos;est lisible par aucun script et s&apos;efface au bout de <strong>12 heures</strong>.
        </li>
        <li>Les réponses ne servent qu&apos;à calculer les chiffres de l&apos;événement (total, part de jeunes, part de femmes). Elles ne sont pas publiées une à une.</li>
      </ul>
      <h2>Qui y accède ?</h2>
      <ul>
        <li>Les coordonnées des référents ne sont <strong>jamais publiées</strong> ni transmises à un service d&apos;IA. Elles sont visibles de l&apos;Institut et du responsable de la communauté concernée.</li>
        <li>Le registre des conventions est réservé aux administrateurs de l&apos;Institut ; chaque consultation est journalisée.</li>
        <li>
          Les fonctions d&apos;IA sont facultatives : tous les chiffres sont calculés sans elles. Quand l&apos;Institut en active une (Gemini de Google, offre gratuite, ou Claude d&apos;Anthropic), elle ne reçoit que des données d&apos;activité (titres, dates, chiffres agrégés, comptes rendus), et le document d&apos;une convention seulement si l&apos;Institut l&apos;autorise et qu&apos;un administrateur le fait lire.
          Sur l&apos;offre gratuite de Gemini, Google peut utiliser les contenus reçus pour améliorer ses services et les faire relire par des personnes : c&apos;est pourquoi l&apos;envoi des conventions peut être désactivé, et aucune coordonnée n&apos;est jamais envoyée.
        </li>
      </ul>
      <h2>Durée de conservation</h2>
      <p>
        Coordonnées des référents : 2 ans à compter du consentement. Un mois avant l&apos;échéance, l&apos;espace de gestion le signale : soit la personne
        renouvelle son accord (nouvelle date et nouvelle source enregistrées, conservation prolongée de 2 ans, action inscrite au journal), soit ses coordonnées
        sont effacées. Historique des événements : conservé comme archive de l&apos;Institut.
      </p>
      <h2>Vos droits</h2>
      <p>
        Accès, rectification, opposition et effacement : adressez-vous à l&apos;Institut français du Togo. L&apos;effacement d&apos;un référent est immédiat
        depuis l&apos;espace de gestion et tracé dans le journal. Vous pouvez également saisir l&apos;autorité de protection des données compétente au Togo.
      </p>
      <p><em>Prototype de démonstration : toutes les données affichées sont fictives.</em></p>
    </article>
  );
}
