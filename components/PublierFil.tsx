'use client';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { MAX_VIDEO, DUREE_MAX, dureeVideo, reduire } from '@/components/Stories';

/** Bouton « + » du Fil : publier une photo ou une courte vidéo avec légende, visible 7 jours. */
export function PublierFil() {
  const t = useT();
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [fichier, setFichier] = useState<File | null>(null);
  const [legende, setLegende] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string>();
  const champ = useRef<HTMLInputElement>(null);

  function fermer() { setOuvert(false); setFichier(null); setLegende(''); setErreur(undefined); }

  async function publier() {
    if (!fichier) return;
    setEnvoi(true); setErreur(undefined);
    try {
      const sb = supabaseBrowser();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return router.push('/connexion');
      const video = fichier.type.startsWith('video/');
      if (video) {
        if (fichier.size > MAX_VIDEO) return setErreur(t('st.errBig'));
        if ((await dureeVideo(fichier)) > DUREE_MAX) return setErreur(t('st.errLong'));
      }
      const bucket = video ? 'clips' : 'photos';
      const ext = video ? (fichier.type === 'video/webm' ? 'webm' : fichier.type === 'video/quicktime' ? 'mov' : 'mp4') : 'jpg';
      const path = `${user.id}/fil/${crypto.randomUUID()}.${ext}`;
      const up = await sb.storage.from(bucket).upload(path, video ? fichier : await reduire(fichier), { contentType: video ? fichier.type : 'image/jpeg' });
      if (up.error) throw up.error;
      const { error } = await sb.rpc('ajouter_post_fil', { p_path: path, p_kind: video ? 'video' : 'photo', p_legende: legende.trim() || null });
      if (error) {
        await sb.storage.from(bucket).remove([path]);
        setErreur(error.message.includes('limite_posts') ? t('fil.postLimit') : error.message.includes('contact_interdit') ? t('fil.postContact') : t('fil.postErr'));
        return;
      }
      fermer(); router.refresh();
    } catch { setErreur(t('fil.postErr')); } finally { setEnvoi(false); }
  }

  return (
    <>
      <button type="button" className="fil-plus" aria-label={t('fil.post')} onClick={() => setOuvert(true)}>+</button>
      {ouvert && typeof document !== 'undefined' && createPortal(
        <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('fil.postTitle')} onClick={fermer}>
          <div className="fil-feuille-in" onClick={(e) => e.stopPropagation()}>
            <h2>{t('fil.postTitle')}</h2>
            <p>{t('fil.postHint')}</p>
            <input ref={champ} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" hidden onChange={(e) => { setFichier(e.target.files?.[0] ?? null); e.target.value = ''; }} />
            <button type="button" onClick={() => champ.current?.click()}>{fichier ? `▣ ${fichier.name}` : t('fil.postFile')}</button>
            <textarea value={legende} maxLength={150} rows={3} placeholder={t('fil.postCaption')} aria-label={t('fil.postCaption')} onChange={(e) => setLegende(e.target.value)} />
            <small>{legende.length}/150</small>
            {erreur && <div className="alert" role="alert">{erreur}</div>}
            <button type="button" className="fil-publier" disabled={!fichier || envoi} onClick={() => void publier()}>{envoi ? t('st.sending') : t('fil.postPublish')}</button>
            <button type="button" className="annule" onClick={fermer}>{t('fil.cancel')}</button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
