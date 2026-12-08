import { redirect } from 'next/navigation';
import { ChecklistAccueil, type ItemAccueil } from '@/components/ChecklistAccueil';
import { LogoComplet } from '@/components/Logo';
import { requireUser } from '@/lib/auth';
import { getT } from '@/lib/lang';

export const dynamic = 'force-dynamic';

type Dossier = { demandes: { kind: string; depuis: string }[] } | null;

/**
 * Tableau de bord d'accueil : après la confirmation de l'email, une checklist courte (numéro, profil, vérification,
 * premier like) avec une barre de progression. Chaque ligne mène à la vraie page et dit ce qu'elle fait — pas de
 * fonction factice. Les membres qui ont tout fait arrivent directement dans l'application (voir /espace).
 */
export default async function Accueil() {
  const { supabase, user } = await requireUser();
  const t = await getT();
  const [{ data: profil }, { count: nbLikes }, { data: dossier }] = await Promise.all([
    supabase.from('profiles').select('prenom, nom, phone_e164, account_status').eq('id', user.id).single(),
    supabase.from('swipes').select('from_user', { count: 'exact', head: true }).eq('from_user', user.id).eq('action', 'like'),
    supabase.rpc('mon_dossier'),
  ]);
  if (profil?.account_status === 'suspended' || profil?.account_status === 'banned') redirect('/compte-suspendu');

  const actif = profil?.account_status === 'active';
  const enCours = (((dossier ?? null) as Dossier)?.demandes?.length ?? 0) > 0;
  const items: ItemAccueil[] = [
    { id: 'telephone', etat: profil?.phone_e164 ? 'fait' : 'afaire', href: '/telephone', titre: t('ac.1.t'), texte: t('ac.1.p') },
    { id: 'profil', etat: profil?.prenom && profil?.nom ? 'fait' : 'afaire', href: '/profil', titre: t('ac.2.t'), texte: t('ac.2.p') },
    { id: 'verification', etat: actif ? 'fait' : enCours ? 'cours' : 'afaire', href: '/verification', titre: t('ac.3.t'), texte: t('ac.3.p') },
    { id: 'like', etat: (nbLikes ?? 0) > 0 ? 'fait' : actif ? 'afaire' : 'verrou', href: '/decouvrir', titre: t('ac.4.t'), texte: t('ac.4.p') },
  ];

  return (
    <main className="ph acc">
      <div className="marque-ph"><LogoComplet width={84} /></div>
      <h1>{profil?.prenom ? t('ac.t', { p: profil.prenom }) : t('ac.t0')}</h1>
      <p className="sub">{t('ac.p')}</p>
      <ChecklistAccueil items={items} />
    </main>
  );
}
