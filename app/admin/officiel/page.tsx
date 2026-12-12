import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { requireAdmin, dateHeure } from '@/lib/admin';
import { urlsPhotos } from '@/lib/photos';

export const dynamic = 'force-dynamic';

const BUCKET_PHOTOS = 'photos';
const BUCKET_CLIPS = 'clips';

async function trouverCompteOfficiel() {
  const db = supabaseAdmin();
  const { data } = await db.from('profiles').select('id').eq('is_official', true).limit(1).maybeSingle();
  return data?.id as string | undefined;
}

async function majProfil(formData: FormData) {
  'use server';
  await requireAdmin();
  const db = supabaseAdmin();
  const id = String(formData.get('id'));
  const prenom = String(formData.get('prenom') ?? '').trim() || 'Love Infinity';
  const ville = String(formData.get('ville') ?? '').trim() || null;
  const bio = String(formData.get('bio') ?? '').trim() || null;
  await db.from('profiles').update({ prenom, ville, bio }).eq('id', id);
  revalidatePath('/admin/officiel');
  redirect('/admin/officiel?m=profil_maj');
}

async function basculerPause(formData: FormData) {
  'use server';
  await requireAdmin();
  const db = supabaseAdmin();
  const id = String(formData.get('id'));
  const enPause = String(formData.get('en_pause')) === '1';
  await db.from('profiles').update({ en_pause: enPause }).eq('id', id);
  revalidatePath('/admin/officiel');
  redirect(`/admin/officiel?m=${enPause ? 'pause_on' : 'pause_off'}`);
}

async function changerPhoto(formData: FormData) {
  'use server';
  await requireAdmin();
  const db = supabaseAdmin();
  const id = String(formData.get('id'));
  const fichier = formData.get('photo') as File | null;
  if (!fichier || fichier.size === 0) redirect('/admin/officiel?m=erreur_photo');
  const ext = (fichier.name.split('.').pop() || 'jpg').toLowerCase();
  const chemin = `${id}/profil.${ext}`;
  const buffer = Buffer.from(await fichier.arrayBuffer());
  const { error } = await db.storage.from(BUCKET_PHOTOS).upload(chemin, buffer, { contentType: fichier.type || 'image/jpeg', upsert: true });
  if (error) redirect('/admin/officiel?m=erreur_photo');
  await db.from('profile_photos').delete().eq('user_id', id);
  await db.from('profile_photos').insert({ user_id: id, path: chemin, position: 0 });
  revalidatePath('/admin/officiel');
  redirect('/admin/officiel?m=photo_maj');
}

async function publierContenu(formData: FormData) {
  'use server';
  await requireAdmin();
  const db = supabaseAdmin();
  const id = String(formData.get('id'));
  const destination = String(formData.get('destination')) === 'fil' ? 'fil' : 'story';
  const legende = String(formData.get('legende') ?? '').trim() || null;
  const fichier = formData.get('media') as File | null;
  if (!fichier || fichier.size === 0) redirect('/admin/officiel?m=erreur_media');
  const estVideo = fichier.type.startsWith('video/');
  const ext = (fichier.name.split('.').pop() || (estVideo ? 'mp4' : 'jpg')).toLowerCase();
  const bucket = estVideo ? BUCKET_CLIPS : BUCKET_PHOTOS;
  const chemin = `${id}/${destination}/manuel_${Date.now()}.${ext}`;
  const buffer = Buffer.from(await fichier.arrayBuffer());
  const { error } = await db.storage.from(bucket).upload(chemin, buffer, { contentType: fichier.type, upsert: false });
  if (error) redirect('/admin/officiel?m=erreur_media');
  await db.from('stories').insert({
    user_id: id,
    path: chemin,
    kind: estVideo ? 'video' : 'photo',
    destination,
    legende,
    ...(destination === 'fil' ? { expires_at: new Date(Date.now() + 7 * 86400000).toISOString() } : {}),
  });
  revalidatePath('/admin/officiel');
  redirect('/admin/officiel?m=publie');
}

async function supprimerContenu(formData: FormData) {
  'use server';
  await requireAdmin();
  const db = supabaseAdmin();
  const storyId = String(formData.get('story_id'));
  const path = String(formData.get('path'));
  const kind = String(formData.get('kind'));
  await db.from('stories').delete().eq('id', storyId);
  if (path) await db.storage.from(kind === 'video' ? BUCKET_CLIPS : BUCKET_PHOTOS).remove([path]);
  revalidatePath('/admin/officiel');
  redirect('/admin/officiel?m=supprime');
}

const MESSAGES: Record<string, string> = {
  profil_maj: 'Profil mis à jour.',
  photo_maj: 'Photo de profil mise à jour.',
  pause_on: 'Publication automatique mise en pause.',
  pause_off: 'Publication automatique réactivée.',
  publie: 'Contenu publié.',
  supprime: 'Contenu supprimé.',
  erreur_photo: 'Erreur lors de l’upload de la photo.',
  erreur_media: 'Erreur lors de l’upload du média.',
};

export default async function CompteOfficiel({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireAdmin();
  const { m } = await searchParams;
  const db = supabaseAdmin();
  const id = await trouverCompteOfficiel();

  if (!id) {
    return (
      <>
        <h1>Compte officiel</h1>
        <p className="adm-empty">Aucun compte officiel trouvé (aucun profil avec <code>is_official = true</code>).</p>
      </>
    );
  }

  const [{ data: p }, { data: photos }, { data: contenus }] = await Promise.all([
    db.from('profiles').select('prenom,ville,bio,en_pause,verification_level,certifie_le').eq('id', id).maybeSingle(),
    db.from('profile_photos').select('path').eq('user_id', id).order('position'),
    db.from('stories').select('id,path,kind,destination,created_at,expires_at,legende').eq('user_id', id).order('created_at', { ascending: false }),
  ]);

  const photoUrls = await urlsPhotos(db, (photos ?? []).map((x) => x.path));
  const actifs = (contenus ?? []).filter((c) => new Date(c.expires_at) > new Date());
  const expires = (contenus ?? []).filter((c) => new Date(c.expires_at) <= new Date());

  // URLs signées pour les contenus actifs (bucket selon le type)
  const signePhotos = new Map<string, string>();
  const signeClips = new Map<string, string>();
  const cheminsPhotos = actifs.filter((c) => c.kind === 'photo').map((c) => c.path).filter(Boolean) as string[];
  const cheminsClips = actifs.filter((c) => c.kind === 'video').map((c) => c.path).filter(Boolean) as string[];
  if (cheminsPhotos.length) {
    const { data } = await db.storage.from(BUCKET_PHOTOS).createSignedUrls(cheminsPhotos, 3600);
    data?.forEach((s) => { if (s.path && s.signedUrl) signePhotos.set(s.path, s.signedUrl); });
  }
  if (cheminsClips.length) {
    const { data } = await db.storage.from(BUCKET_CLIPS).createSignedUrls(cheminsClips, 3600);
    data?.forEach((s) => { if (s.path && s.signedUrl) signeClips.set(s.path, s.signedUrl); });
  }

  return (
    <>
      <header className="adm-hero">
        <div>
          <p className="adm-sur">Compte certifié, géré par l’administration</p>
          <h1>{p?.prenom ?? 'Love Infinity'} <span className="adm-pill good">Certifié ✓</span>{p?.en_pause && <span className="adm-pill warn">En pause</span>}</h1>
          <p className="lede">Sert à préchauffer les Stories et le Fil : visible par tous les membres actifs, quelle que soit leur préférence. Le cron quotidien publie automatiquement un contenu par jour tant que la pause n’est pas activée.</p>
        </div>
      </header>

      {m && MESSAGES[m] && <div className={m.startsWith('erreur') ? 'adm-alert' : 'adm-ok'} role="status">{MESSAGES[m]}</div>}

      <div className="adm-grid">
        <section className="adm-card">
          <h2>Profil</h2>
          <form action={majProfil} className="adm-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
            <input type="hidden" name="id" value={id} />
            <label>Prénom affiché<input name="prenom" defaultValue={p?.prenom ?? ''} className="adm-input" /></label>
            <label>Ville<input name="ville" defaultValue={p?.ville ?? ''} className="adm-input" /></label>
            <label>Bio<textarea name="bio" defaultValue={p?.bio ?? ''} rows={3} className="adm-input" /></label>
            <button className="adm-btn">Enregistrer</button>
          </form>
        </section>

        <section className="adm-card">
          <h2>Photo de profil</h2>
          {(photos ?? []).length > 0 && photoUrls.get((photos ?? [])[0].path) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrls.get((photos ?? [])[0].path)} alt="" style={{ width: 110, height: 140, objectFit: 'cover', borderRadius: 10, marginBottom: 10 }} />
          )}
          <form action={changerPhoto} encType="multipart/form-data" className="adm-row">
            <input type="hidden" name="id" value={id} />
            <input type="file" name="photo" accept="image/*" required />
            <button className="adm-btn">Remplacer</button>
          </form>
        </section>
      </div>

      <section className="adm-card">
        <h2>Publication automatique</h2>
        <form action={basculerPause} className="adm-row">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="en_pause" value={p?.en_pause ? '0' : '1'} />
          <button className={`adm-btn ${p?.en_pause ? '' : 'ghost'}`}>{p?.en_pause ? 'Réactiver la publication automatique' : 'Mettre en pause'}</button>
          <span className="muted">Quand c’est en pause, le cron quotidien n’insère plus rien automatiquement — tu gardes le contrôle manuel ci-dessous.</span>
        </form>
      </section>

      <section className="adm-card">
        <h2>Publier manuellement</h2>
        <form action={publierContenu} encType="multipart/form-data" className="adm-row" style={{ flexWrap: 'wrap' }}>
          <input type="hidden" name="id" value={id} />
          <select name="destination" className="adm-input" style={{ width: 140 }}>
            <option value="story">Story (24h)</option>
            <option value="fil">Fil (7 jours)</option>
          </select>
          <input type="file" name="media" accept="image/*,video/*" required />
          <input type="text" name="legende" placeholder="Légende (optionnel)" className="adm-input" style={{ flex: 1, minWidth: 160 }} />
          <button className="adm-btn">Publier</button>
        </form>
      </section>

      <section className="adm-card">
        <h2>Contenus actifs ({actifs.length})</h2>
        {actifs.length === 0 ? <p className="adm-empty">Aucun contenu actif.</p> : (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {actifs.map((c) => {
              const url = c.kind === 'video' ? signeClips.get(c.path ?? '') : signePhotos.get(c.path ?? '');
              return (
                <div key={c.id} className="adm-card" style={{ width: 180, padding: 10 }}>
                  <p className="muted" style={{ marginTop: 0 }}>{c.destination === 'fil' ? 'Fil' : 'Story'} · {c.kind}</p>
                  {url && c.kind === 'video' && <video src={url} controls style={{ width: '100%', borderRadius: 8 }} />}
                  {url && c.kind === 'photo' && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt="" style={{ width: '100%', borderRadius: 8 }} />
                  )}
                  {c.legende && <p style={{ fontSize: 13 }}>{c.legende}</p>}
                  <p className="muted" style={{ fontSize: 12 }}>Expire le {dateHeure(c.expires_at)}</p>
                  <form action={supprimerContenu}>
                    <input type="hidden" name="story_id" value={c.id} />
                    <input type="hidden" name="path" value={c.path ?? ''} />
                    <input type="hidden" name="kind" value={c.kind} />
                    <button className="adm-btn danger sm">Supprimer</button>
                  </form>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {expires.length > 0 && (
        <section className="adm-card">
          <h2>Historique ({expires.length})</h2>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {expires.slice(0, 20).map((c) => (
              <li key={c.id}>{dateHeure(c.created_at)} · {c.destination === 'fil' ? 'Fil' : 'Story'} · {c.kind}{c.legende ? ` · « ${c.legende} »` : ''}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
