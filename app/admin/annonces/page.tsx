import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { dateCourte, nombre, requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

const MESSAGES: Record<string, string> = { cree: 'Annonce créée.', maj: 'Annonce mise à jour.', suppr: 'Annonce supprimée.', erreur: 'Action impossible : vérifie les champs (liens en https://, date de fin après le début).' };
const fin = (m: string) => { revalidatePath('/admin/annonces'); redirect(`/admin/annonces?m=${m}`); };

async function creer(fd: FormData) {
  'use server';
  await requireAdmin();
  const s = (k: string) => String(fd.get(k) ?? '').trim();
  const debut = s('debut') ? new Date(`${s('debut')}T00:00:00Z`) : new Date();
  const finD = new Date(`${s('fin')}T23:59:59Z`);
  const pays = s('pays').split(/[\s,;]+/).map((p) => p.toUpperCase()).filter((p) => /^[A-Z]{2}$/.test(p));
  if (!s('annonceur') || !s('titre') || Number.isNaN(+finD)) return fin('erreur');
  const { error } = await supabaseAdmin().from('annonces').insert({
    annonceur: s('annonceur'), titre: s('titre'), texte: s('texte') || null, media_url: s('media_url'), media_kind: s('media_kind') === 'video' ? 'video' : 'photo',
    lien: s('lien'), cta: s('cta') || 'Découvrir', pays: pays.length ? pays : null, debut: debut.toISOString(), fin: finD.toISOString(),
  });
  fin(error ? 'erreur' : 'cree');
}

async function agir(fd: FormData) {
  'use server';
  await requireAdmin();
  const id = String(fd.get('id'));
  const op = String(fd.get('op'));
  const db = supabaseAdmin();
  if (op === 'supprimer') return fin((await db.from('annonces').delete().eq('id', id)).error ? 'erreur' : 'suppr');
  fin((await db.from('annonces').update({ actif: op === 'activer' }).eq('id', id)).error ? 'erreur' : 'maj');
}

export default async function Annonces({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  await requireAdmin();
  const { data } = await supabaseAdmin().from('annonces').select('*').order('created_at', { ascending: false });
  const liste = data ?? [];
  const maintenant = Date.now();
  return (
    <>
      <header>
        <h1>Annonces du fil</h1>
        <p className="lede">Une annonce s’affiche toutes les 5 stories, avec la mention « Sponsorisé ». Les abonnés Premium n’en voient pas. Laisse « Pays » vide pour viser tous les pays, sinon liste des codes (CI, SN, FR…). Le visuel et le lien doivent commencer par https://.</p>
      </header>
      {m && MESSAGES[m] && <div className={m === 'erreur' ? 'adm-alert' : 'adm-ok'} role="status">{MESSAGES[m]}</div>}
      <section className="adm-card" aria-labelledby="h-new">
        <h2 id="h-new">Nouvelle annonce</h2>
        <form action={creer} className="adm-row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <input className="adm-input" name="annonceur" placeholder="Annonceur" aria-label="Annonceur" required maxLength={80} />
          <input className="adm-input" name="titre" placeholder="Titre" aria-label="Titre" required maxLength={80} />
          <input className="adm-input" name="texte" placeholder="Texte court (facultatif)" aria-label="Texte" maxLength={160} style={{ width: 240 }} />
          <input className="adm-input" name="media_url" placeholder="https://… visuel (image ou vidéo)" aria-label="Adresse du visuel" required style={{ width: 280 }} />
          <select className="adm-input" name="media_kind" aria-label="Type de visuel"><option value="photo">Image</option><option value="video">Vidéo</option></select>
          <input className="adm-input" name="lien" placeholder="https://… lien du bouton" aria-label="Lien" required style={{ width: 260 }} />
          <input className="adm-input" name="cta" placeholder="Bouton (Découvrir)" aria-label="Texte du bouton" maxLength={24} style={{ width: 150 }} />
          <input className="adm-input" name="pays" placeholder="Pays (CI, SN…)" aria-label="Pays visés" style={{ width: 140 }} />
          <label className="muted" htmlFor="d1">Du</label><input id="d1" className="adm-input" name="debut" type="date" />
          <label className="muted" htmlFor="d2">Au</label><input id="d2" className="adm-input" name="fin" type="date" required />
          <button className="adm-btn" type="submit">Créer l’annonce</button>
        </form>
      </section>
      <section className="adm-card" aria-labelledby="h-list">
        <h2 id="h-list">Annonces ({liste.length})</h2>
        {liste.length === 0 ? <p className="adm-empty">Aucune annonce. Le fil reste sans publicité tant que tu n’en crées pas.</p> : (
          <div className="adm-table-wrap"><table>
            <thead><tr><th>Annonceur</th><th>Titre</th><th>Période</th><th>Pays</th><th className="num">Vues</th><th className="num">Clics</th><th className="num">Taux</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>
              {liste.map((a) => {
                const enCours = a.actif && +new Date(a.debut) <= maintenant && +new Date(a.fin) >= maintenant;
                return (
                  <tr key={a.id}>
                    <td><b>{a.annonceur}</b></td><td>{a.titre}</td>
                    <td>{dateCourte(a.debut)} → {dateCourte(a.fin)}</td><td>{a.pays?.join(', ') ?? 'Tous'}</td>
                    <td className="num">{nombre(a.vues)}</td><td className="num">{nombre(a.clics)}</td>
                    <td className="num">{a.vues ? `${((a.clics / a.vues) * 100).toFixed(1)} %` : '—'}</td>
                    <td>{enCours ? 'En diffusion' : a.actif ? 'Hors période' : 'Désactivée'}</td>
                    <td>
                      <form action={agir} className="adm-row" style={{ gap: 6 }}>
                        <input type="hidden" name="id" value={a.id} />
                        <button className="adm-btn sm" name="op" value={a.actif ? 'desactiver' : 'activer'} type="submit">{a.actif ? 'Désactiver' : 'Activer'}</button>
                        <button className="adm-btn danger sm" name="op" value="supprimer" type="submit">Supprimer</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
