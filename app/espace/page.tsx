import { redirect } from 'next/navigation';
import { requireComplet, requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Point d'entrée après connexion ou confirmation d'email : les administrateurs arrivent sur le tableau de bord,
 * les membres dont l'inscription est en cours reprennent à la première étape non faite (téléphone via
 * requireComplet, profil, à propos, style de vie, vérification des photos), les autres dans l'application.
 */
export default async function Espace() {
  const { supabase } = await requireUser();
  const { data: admin } = await supabase.rpc('is_admin');
  if (admin) redirect('/admin');
  const { supabase: sb, user } = await requireComplet();
  const { data: profil } = await sb.from('profiles').select('account_status,prenom,intention').eq('id', user.id).single();
  if (profil?.account_status === 'pending') {
    if (!profil.prenom) redirect('/profil');
    if (!profil.intention) redirect('/profil/apropos');
    redirect('/verification');
  }
  redirect('/decouvrir');
}
