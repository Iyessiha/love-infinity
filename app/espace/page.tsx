import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Point d'entrée après connexion ou confirmation d'email : les administrateurs arrivent sur le tableau de bord,
 * les membres dont l'inscription est terminée (numéro, profil, vérification) dans l'application, les autres sur le
 * tableau de bord d'accueil (/accueil), qui reprend l'inscription là où elle s'est arrêtée, étape par étape.
 */
export default async function Espace() {
  const { supabase, user } = await requireUser();
  const { data: admin } = await supabase.rpc('is_admin');
  if (admin) redirect('/admin');
  const { data: profil } = await supabase
    .from('profiles')
    .select('phone_e164, prenom, account_status')
    .eq('id', user.id)
    .single();
  if (profil?.account_status === 'suspended' || profil?.account_status === 'banned') redirect('/compte-suspendu');
  const pret = Boolean(profil?.phone_e164 && profil?.prenom && profil?.account_status === 'active');
  redirect(pret ? '/decouvrir' : '/accueil');
}
