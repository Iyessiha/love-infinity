'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { ImageIcon, PlusIcon, XIcon } from '@/components/Icons';
import { reduire } from '@/components/Stories';
import { MAX_VIDEO, extVideo, preparerVideo } from '@/lib/video';

const FONDS = [0, 1, 2, 3, 4, 5] as const;

/** Bouton « + » et feuille de création : photo/vidéo au choix en Fil (7 j) ou en story (24 h) avec aperçu, ou pensée texte colorée (story, 24 h). */
export function PublierFil({
  ouvertExterne = false,
  onFermerExterne,
  prefill = null,
}: {
  ouvertExterne?: boolean;
  onFermerExterne?: () => void;
  /** Ouvre directement en mode texte avec une phrase déjà commencée (défi du jour, idée du Fil vide). */
  prefill?: { texte: string } | null;
} = {}) {
  const t = useT();
  const router = useRouter();
  const [ouvertLocal, setOuvertLocal] = useState(false);
  const ouvert = ouvertLocal || ouvertExterne;
  // Le pré-remplissage s'applique à chaque ouverture demandée avec un nouvel objet `prefill`.
  useEffect(() => {
    if (!ouvert || !prefill) return;
    setMode('texte');
    setTexte(prefill.texte);
    setErreur(undefined);
  }, [ouvert, prefill]);

  const [mode, setMode] = useState<'media' | 'texte'>('media');
  // Format choisi explicitement pour un média : post du Fil (7 j, avec légende) ou story (24 h, anneau + Fil).
  const [dest, setDest] = useState<'fil' | 'story'>('fil');
  const [fichier, setFichier] = useState<File | null>(null);
  const [apercuUrl, setApercuUrl] = useState<string | null>(null);
  const [legende, setLegende] = useState('');
  const [texte, setTexte] = useState('');
  const [fond, setFond] = useState<number>(0);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string>();
  // Vidéo trop longue ou trop lourde : découpage/ré-encodage dans le navigateur, avec la progression.
  const [decoupe, setDecoupe] = useState<number | null>(null);
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!fichier) {
      setApercuUrl(null);
      return;
    }
    const u = URL.createObjectURL(fichier);
    setApercuUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [fichier]);

  useEffect(() => {
    if (!ouvert) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !envoi) fermer(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert, envoi]);

  function fermer() {
    if (envoi) return;
    setOuvertLocal(false);
    onFermerExterne?.();
    setFichier(null);
    setLegende('');
    setTexte('');
    setDest('fil');
    setErreur(undefined);
  }

  async function publierMedia() {
    if (!fichier) return;
    setEnvoi(true); setErreur(undefined); setDecoupe(null);
    try {
      const sb = supabaseBrowser();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return router.push('/connexion');
      const video = fichier.type.startsWith('video/');
      // Vidéo : jusqu'à 60 s (au-delà, on publie les 60 premières secondes) et 50 Mo au plus après préparation.
      let media: Blob = fichier;
      let typeMedia = fichier.type;
      if (video) {
        const prete = await preparerVideo(fichier, (r) => setDecoupe(r));
        if ('erreur' in prete) return setErreur(t(prete.erreur));
        media = prete.blob;
        typeMedia = prete.blob.type || fichier.type;
        if (media.size > MAX_VIDEO) return setErreur(t('st.errBig'));
      }
      const bucket = video ? 'clips' : 'photos';
      const ext = video ? extVideo(typeMedia) : 'jpg';
      const path = `${user.id}/${dest === 'story' ? 'stories' : 'fil'}/${crypto.randomUUID()}.${ext}`;
      const up = await sb.storage.from(bucket).upload(path, video ? media : await reduire(fichier), { contentType: video ? typeMedia : 'image/jpeg' });
      if (up.error) throw up.error;
      // Même RPC que l'anneau « + » du rail pour une story ; même RPC que le Fil historique pour un post.
      const { error } = dest === 'story'
        ? await sb.rpc('ajouter_story', { p_path: path, p_kind: video ? 'video' : 'photo' })
        : await sb.rpc('ajouter_post_fil', { p_path: path, p_kind: video ? 'video' : 'photo', p_legende: legende.trim() || null });
      if (error) {
        await sb.storage.from(bucket).remove([path]);
        const code = error.message ?? '';
        setErreur(code.includes('limite_stories') ? t('st.limit') : code.includes('limite_posts') ? t('fil.postLimit') : code.includes('contact_interdit') ? t('fil.postContact') : t('fil.postErr'));
        return;
      }
      setOuvertLocal(false);
      onFermerExterne?.();
      setFichier(null);
      setLegende('');
      setDest('fil');
      router.refresh();
    } catch { setErreur(t('fil.postErr')); } finally { setEnvoi(false); setDecoupe(null); }
  }

  async function publierTexte() {
    const propre = texte.trim();
    if (!propre) return;
    setEnvoi(true); setErreur(undefined);
    try {
      const sb = supabaseBrowser();
      const { error } = await sb.rpc('ajouter_story_texte', { p_texte: propre, p_fond: fond });
      if (error) {
        setErreur(
          error.message.includes('limite_stories') ? t('st.limit')
            : error.message.includes('contact_interdit') ? t('fil.postContact')
            : t('fil.postErr'),
        );
        return;
      }
      setOuvertLocal(false);
      onFermerExterne?.();
      setTexte('');
      router.refresh();
    } catch { setErreur(t('fil.postErr')); } finally { setEnvoi(false); }
  }

  const estVideo = Boolean(fichier?.type.startsWith('video/'));
  const peutPublier = mode === 'media' ? Boolean(fichier) : texte.trim().length > 0;

  return (
    <>
      <button type="button" className="fil-plus" aria-label={t('fil.post')} onClick={() => setOuvertLocal(true)}>
        <PlusIcon size={22} />
        <span className="fil-plus-txt">{t('fil.postShort')}</span>
      </button>
      {ouvert && typeof document !== 'undefined' && createPortal(
        <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('fil.postTitle')} onClick={fermer}>
          <div className="fil-feuille-in fil-composer" onClick={(e) => e.stopPropagation()}>
            <div className="fil-comp-tete">
              <h2>{t('fil.postTitle')}</h2>
              <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={fermer}><XIcon size={18} /></button>
            </div>

            <div className="fil-comp-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'media'}
                className={mode === 'media' ? 'on' : ''}
                onClick={() => { setMode('media'); setErreur(undefined); }}
              >
                {t('fil.tabMedia')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'texte'}
                className={mode === 'texte' ? 'on' : ''}
                onClick={() => { setMode('texte'); setErreur(undefined); }}
              >
                {t('fil.tabTexte')}
              </button>
            </div>

            {mode === 'media' ? (
              <>
                <div className="fil-comp-dest" role="radiogroup" aria-label={t('fil.destLabel')}>
                  {(['fil', 'story'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      role="radio"
                      aria-checked={dest === d}
                      className={dest === d ? 'on' : ''}
                      onClick={() => { setDest(d); setErreur(undefined); }}
                    >
                      <b>{t(`fil.dest.${d}`)}</b>
                      <small>{t(`fil.destSub.${d}`)}</small>
                    </button>
                  ))}
                </div>
                <p className="fil-comp-hint">{t(dest === 'fil' ? 'fil.postHint' : 'fil.storyHint')}</p>
                <input
                  ref={champ}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                  hidden
                  onChange={(e) => { setFichier(e.target.files?.[0] ?? null); e.target.value = ''; setErreur(undefined); }}
                />
                {apercuUrl ? (
                  <div className="fil-apercu-media">
                    {estVideo ? (
                      <video src={apercuUrl} controls muted playsInline />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={apercuUrl} alt="" />
                    )}
                    <button type="button" className="fil-changer-media" onClick={() => champ.current?.click()}>
                      {t('fil.changeFile')}
                    </button>
                  </div>
                ) : (
                  <button type="button" className="fil-drop" onClick={() => champ.current?.click()}>
                    <span className="fil-drop-ico"><ImageIcon size={26} /></span>
                    <b>{t('fil.dropTitle')}</b>
                    <small>{t('fil.dropSub')}</small>
                  </button>
                )}
                {dest === 'fil' && <div className="fil-champ-wrap">
                  <textarea
                    value={legende}
                    maxLength={150}
                    rows={2}
                    placeholder={t('fil.postCaption')}
                    aria-label={t('fil.postCaption')}
                    onChange={(e) => setLegende(e.target.value)}
                  />
                  <small>{legende.length}/150</small>
                </div>}
              </>
            ) : (
              <>
                <p className="fil-comp-hint">{t('fil.textHint')}</p>
                <div className={`fil-carte-texte st-fond f${fond}`}>
                  <textarea
                    value={texte}
                    maxLength={200}
                    rows={4}
                    placeholder={t('fil.textPh')}
                    aria-label={t('fil.textPh')}
                    onChange={(e) => setTexte(e.target.value)}
                  />
                </div>
                <div className="fil-comp-fonds-bar">
                  <div className="st-fonds" role="radiogroup" aria-label={t('fil.bgLabel')}>
                    {FONDS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        role="radio"
                        aria-checked={fond === f}
                        aria-label={`${t('fil.bgLabel')} ${f + 1}`}
                        className={`st-fond f${f}${fond === f ? ' on' : ''}`}
                        onClick={() => setFond(f)}
                      />
                    ))}
                  </div>
                  <small>{texte.length}/200</small>
                </div>
              </>
            )}

            {erreur && <div className="alert" role="alert">{erreur}</div>}

            <div className="fil-comp-actions">
              <button type="button" className="annule" onClick={fermer}>{t('fil.cancel')}</button>
              <button
                type="button"
                className="fil-publier"
                disabled={!peutPublier || envoi}
                onClick={() => void (mode === 'media' ? publierMedia() : publierTexte())}
              >
                {envoi ? (decoupe === null ? t('st.sending') : t('st.trimming', { p: Math.round(decoupe * 100) })) : t('fil.postPublish')}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
