import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { dateCourte, nombre, requireAdmin } from '@/lib/admin';
import { emailRelanceInscription } from '@/lib/email';
import { supabaseAdmin } from '@/lib/supabase/admin';

type Etape = 'telephone' | 'identite' | 'photos';
const LIBELLE: Record<Etape, string> = {
  telephone: 'Numéro de téléphone',
  identite: 'Profil (prénom, date de naissance)',
  photos: 'Photos et selfie',
};
const MESSAGES: Record<string, string> = {
  relance: 'Relance envoyée.',
  deja: 'Relance déjà envoyée aujourd’hui pour ce compte.',
  erreur: 'Envoi impossible : compte introuvable ou plus en attente.',
};

/** Étape bloquante, dans l'ordre où le membre doit la faire. */
function etapeManquante(p: { phone_e164: string | null; prenom: string | null; birth_date: string | null }, aPhoto: boolean, aSelfie: boolean): Etape {
  if (!p.phone_e164) return 'telephone';
  if (!p.prenom || !p.birth_date) return 'identite';
  if (!aPhoto || !aSelfie) return 'photos';
  return 'photos';
}

async function relancer(formData: FormData) {
  'use server';
  await requireAdmin();
  const db = supabaseAdmin();
  const id = String(formData.get('id'));
  const etape = String(formData.get('etape')) as Etape;
  if (!['telephone', 'identite', 'photos'].includes(etape)) redirect('/admin/comptes-en-attente?m=erreur');
  const { data: p } = await db.from('profiles').select('id,account_status').eq('id', id).maybeSingle();
  if (!p || p.account_status !== 'pending') redirect('/admin/comptes-en-attente?m=erreur');
  // Une seule relance par compte et par jour, même si on clique deux fois.
  const cle = `admin-relance:${etape}:${new Date().toISOString().slice(0, 10)}`;
  const { error: deja } = await db.from('notif_envoyees').insert({ user_id: id, cle });
  if (deja) redirect('/admin/comptes-en-attente?m=deja');
  const ok = await emailRelanceInscription(id, etape);
  if (!ok) {
    await db.from('notif_envoyees').delete().eq('user_id', id).eq('cle', cle);
    redirect('/admin/comptes-en-attente?m=erreur');
  }
  revalidatePath('/admin/comptes-en-attente');
  redirect('/admin/comptes-en-attente?m=relance');
}

export default async function ComptesEnAttente({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireAdmin();
  const { m } = await searchParams;
  const db = supabaseAdmin();

  const { data: pendings } = await db.from('profiles')
    .select('id,prenom,birth_date,phone_e164,pays,created_at')
    .eq('account_status', 'pending')
    .order('created_at', { ascending: true });
  const liste = pendings ?? [];
  const ids = liste.map((p) => p.id);

  const [{ data: photos }, { data: selfies }] = await Promise.all([
    ids.length ? db.from('profile_photos').select('user_id').in('user_id', ids) : Promise.resolve({ data: [] as { user_id: string }[] }),
    ids.length ? db.from('verifications').select('user_id').in('user_id', ids).eq('kind', 'selfie').eq('status', 'approved') : Promise.resolve({ data: [] as { user_id: string }[] }),
  ]);
  const avecPhoto = new Set((photos ?? []).map((x) => x.user_id));
  const avecSelfie = new Set((selfies ?? []).map((x) => x.user_id));

  const lignes = liste.map((p) => {
    const etape = etapeManquante(p, avecPhoto.has(p.id), avecSelfie.has(p.id));
    const jours = Math.floor((Date.now() - new Date(p.created_at).getTime()) / 86400000);
    return { ...p, etape, jours };
  });
  const compte = (e: Etape) => lignes.filter((l) => l.etape === e).length;

  return (
    <>
      <header>
        <h1>Comptes en attente ({nombre(lignes.length)})</h1>
        <p className="lede">Inscriptions non terminées. Chaque ligne indique l’étape qui bloque le membre. La relance envoie l’email correspondant à cette étape, une fois par jour au maximum. Les relances automatiques ne partent qu’à J+1 et J+3 : au-delà, seule cette relance manuelle est possible.</p>
      </header>

      {m && MESSAGES[m] && <div className={m === 'relance' ? 'adm-ok' : 'adm-alert'} role="status">{MESSAGES[m]}</div>}

      <div className="adm-tiles">
        <div className="adm-tile"><b>{nombre(compte('telephone'))}</b><span>Sans numéro de téléphone</span></div>
        <div className="adm-tile"><b>{nombre(compte('identite'))}</b><span>Profil incomplet</span></div>
        <div className="adm-tile"><b>{nombre(compte('photos'))}</b><span>Sans photo ou sans selfie validé</span></div>
        <div className="adm-tile"><b>{nombre(lignes.filter((l) => l.jours >= 7).length)}</b><span>Inscrits depuis plus de 7 jours</span></div>
      </div>

      <section className="adm-card" aria-labelledby="h-liste">
        <h2 id="h-liste">Liste</h2>
        {lignes.length === 0 ? <p className="adm-empty">Aucun compte en attente.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Prénom</th><th>Pays</th><th>Inscrit le</th><th className="num">Jours</th><th>Étape bloquante</th><th>Relance</th></tr></thead>
            <tbody>{lignes.map((l) => (
              <tr key={l.id}>
                <td>{l.prenom ?? '—'}</td>
                <td>{l.pays ?? '—'}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{dateCourte(l.created_at)}</td>
                <td className="num">{nombre(l.jours)}</td>
                <td>{LIBELLE[l.etape]}</td>
                <td>
                  <form action={relancer}>
                    <input type="hidden" name="id" value={l.id} />
                    <input type="hidden" name="etape" value={l.etape} />
                    <button type="submit" className="adm-btn ghost">Relancer</button>
                  </form>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
