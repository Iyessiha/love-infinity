import { InfoPage } from '@/components/InfoPage';
import { SITE } from '@/lib/site';

/** Page publique : comment les profils sont vérifiés (français). */
export function CommentVerifie() {
  return (
    <InfoPage lang="fr" path="/comment-on-verifie" titre="Comment on vérifie les profils" maj={SITE.maj.fr} cta={false} intro="Chaque profil vérifié a passé trois étapes. Voici lesquelles, et ce qui est fait de tes données.">
      <h2 className="lp-doc-h2">Tes photos</h2>
      <p>Une vraie personne, bien visible, seule sur la photo. Chaque nouvelle photo est contrôlée, puis publiée.</p>
      <h2 className="lp-doc-h2">Une vidéo selfie</h2>
      <p>Tu appuies sur « Commencer », tu fais le geste demandé pendant quatre secondes, puis tu relis la vidéo avant de l’envoyer. Notre équipe la vérifie.</p>
      <h2 className="lp-doc-h2">Une pièce d’identité</h2>
      <p>Carte, passeport ou permis. Notre équipe vérifie qu’elle correspond à ton profil. Ce niveau est facultatif : il donne le badge « Certifié », une visibilité prioritaire et 7 jours d’Essentiel offerts.</p>
      <h2 className="lp-doc-h2">Tes données restent protégées</h2>
      <p>La vidéo selfie et la pièce sont supprimées dès la décision. Une image fixe de ta selfie est gardée tant que ton compte est actif, pour contrôler tes nouvelles photos, et elle disparaît avec ton compte.</p>
      <h2 className="lp-doc-h2">Une aide de l’IA, pas une décision automatique</h2>
      <p>Un outil d’intelligence artificielle aide notre équipe à repérer les photos suspectes et à comparer les visages. Toute validation ou tout refus est décidé par une personne.</p>
      <h2 className="lp-doc-h2">Quand ton profil devient visible</h2>
      <p>Ton profil devient visible et tu accèdes à toute l’application (découverte, matchs, messages) dès que ton numéro, ta photo et ta vidéo selfie sont validés. La pièce d’identité ajoute le badge « Certifié », une visibilité prioritaire et 7 jours d’Essentiel offerts. Notre équipe peut l’exiger sur un profil.</p>
    </InfoPage>
  );
}
