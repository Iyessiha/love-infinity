'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { MAX_VIDEO } from '@/lib/verification';
import { useT } from '@/components/I18n';
import { BarreMembre } from '@/components/BarreMembre';

type Etat = 'intro' | 'enregistre' | 'relecture' | 'envoi';
/** Durée fixe de la vidéo : assez pour faire le geste, puis arrêt automatique. */
const DUREE_MS = 4000;

export default function Selfie() {
  const router = useRouter();
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const apercu = useRef<HTMLVideoElement>(null);
  const flux = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const morceaux = useRef<Blob[]>([]);
  const capture = useRef<Blob | null>(null);
  const [etat, setEtat] = useState<Etat>('intro');
  const [geste, setGeste] = useState('');
  // Compte à rebours affiché dans l'anneau : la personne voit que la vidéo tourne vraiment et combien de temps il reste.
  const [reste, setReste] = useState(DUREE_MS);
  const [vid, setVid] = useState<string>();
  const [erreur, setErreur] = useState<string>();
  const [essai, setEssai] = useState<{ blob: Blob; type: string; url: string }>();

  useEffect(() => {
    if (etat !== 'enregistre') return;
    const debut = performance.now();
    const id = window.setInterval(() => setReste(Math.max(0, DUREE_MS - (performance.now() - debut))), 100);
    return () => window.clearInterval(id);
  }, [etat]);

  // Arrête la caméra en quittant la page.
  useEffect(() => () => flux.current?.getTracks().forEach((k) => k.stop()), []);

  // Remet la caméra dans l'aperçu dès que la vidéo de direct est affichée (après une reprise).
  useEffect(() => {
    if ((etat === 'enregistre' || etat === 'intro') && video.current && flux.current && !video.current.srcObject) {
      video.current.srcObject = flux.current;
      video.current.play().catch(() => {});
    }
  }, [etat]);

  /** Active la caméra, crée la demande (le geste est tiré par la base), puis lance l'enregistrement tout de suite. */
  async function commencer() {
    setErreur(undefined);
    const supabase = supabaseBrowser();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/connexion');
    try {
      if (!flux.current) flux.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
    } catch {
      return setErreur(t('vf.sf.perm'));
    }
    if (video.current && !video.current.srcObject) { video.current.srcObject = flux.current; await video.current.play().catch(() => {}); }
    // Reprise : une demande selfie restée sans vidéo (envoi interrompu, onglet fermé…) se reprend telle quelle,
    // au lieu de buter sur « une vérification est déjà en cours ».
    const reprendre = async () => {
      const { data } = await supabase.rpc('reprendre_selfie');
      const r = Array.isArray(data) ? data[0] : data;
      return r?.id ? { id: r.id as string, gesture: (r.gesture as string | null) ?? '' } : null;
    };
    let id = vid;
    if (!id) {
      const vide = await reprendre();
      if (vide) {
        id = vide.id; setVid(vide.id); setGeste(vide.gesture);
      } else {
        const { data, error } = await supabase.from('verifications').insert({ user_id: user.id, kind: 'selfie' }).select('id, gesture').single();
        if (error || !data) {
          // Course possible avec un autre onglet : la demande vient d'apparaître, on la reprend si elle est vide.
          const apres = error?.message.includes('trop_essais') ? null : await reprendre();
          if (!apres) {
            flux.current?.getTracks().forEach((k) => k.stop());
            flux.current = null;
            return setErreur(error?.message.includes('trop_essais') ? t('vf.tooMany') : t('vf.sf.busy'));
          }
          id = apres.id; setVid(apres.id); setGeste(apres.gesture);
        } else {
          id = data.id; setVid(data.id); setGeste(data.gesture ?? '');
        }
      }
    }
    enregistrer();
  }

  /** Enregistre DUREE_MS, puis s'arrête seul et passe à la relecture. */
  function enregistrer() {
    if (!flux.current) return;
    morceaux.current = [];
    const type = MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4';
    const r = new MediaRecorder(flux.current, { mimeType: type, videoBitsPerSecond: 1_200_000 });
    r.ondataavailable = (e) => e.data.size && morceaux.current.push(e.data);
    r.onstop = () => {
      const blob = new Blob(morceaux.current, { type });
      setEssai({ blob, type, url: URL.createObjectURL(blob) });
      setEtat('relecture');
    };
    r.start();
    rec.current = r;
    setEtat('enregistre');
    // Image de référence : une capture fixe de la personne, prise pendant l'enregistrement.
    setTimeout(() => capturerReference(), 1500);
    setTimeout(() => r.state === 'recording' && r.stop(), DUREE_MS);
  }

  function capturerReference() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((b) => { if (b) capture.current = b; }, 'image/jpeg', 0.9);
  }

  /** Refaire : une nouvelle prise, même demande et même geste. */
  function refaire() {
    if (essai) URL.revokeObjectURL(essai.url);
    setEssai(undefined);
    if (video.current && flux.current) video.current.srcObject = flux.current;
    enregistrer();
  }

  async function envoyer() {
    if (!essai || !vid) return;
    setEtat('envoi');
    if (essai.blob.size > MAX_VIDEO) { setEtat('relecture'); return setErreur(t('vf.sf.big')); }
    const supabase = supabaseBrowser();
    const { data: { user } } = await supabase.auth.getUser();
    const path = `${user!.id}/selfie-${vid}.${essai.type === 'video/webm' ? 'webm' : 'mp4'}`;
    const up = await supabase.storage.from('verifications').upload(path, essai.blob, { contentType: essai.type });
    if (up.error) {
      // Pas de dossier vide dans la file admin : on annule la demande, le membre peut recommencer.
      await supabase.rpc('annuler_verification_vide', { p_id: vid });
      flux.current?.getTracks().forEach((k) => k.stop());
      setEtat('intro');
      return setErreur(t('vf.sendErr'));
    }
    const { error: errFichier } = await supabase.from('verification_files').insert({ verification_id: vid, side: 'video', file_path: path });
    // Image de référence (gardée pour contrôler les nouvelles photos), séparée de la vidéo qui sera supprimée.
    if (!errFichier && capture.current) {
      const refPath = `${user!.id}/reference-${vid}.jpg`;
      const up2 = await supabase.storage.from('verifications').upload(refPath, capture.current, { contentType: 'image/jpeg' });
      if (!up2.error) await supabase.from('reference_verification').upsert({ user_id: user!.id, path: refPath, cree_le: new Date().toISOString() }, { onConflict: 'user_id' });
    }
    flux.current?.getTracks().forEach((k) => k.stop());
    if (errFichier) {
      await supabase.storage.from('verifications').remove([path]);
      await supabase.rpc('annuler_verification_vide', { p_id: vid });
      setEtat('intro');
      return setErreur(t('vf.sendErr'));
    }
    router.push('/verification');
  }

  return (
    <main className="ph">
      <div className="bar"><i className="on"></i><i className="on"></i><i className="on"></i><i className="on"></i><i className="on"></i></div>
      <h1>{t('vf.sf.t')}</h1>
      <p className="small" style={{ margin: 0, fontWeight: 700, color: 'var(--ok)' }}>{t('vf.sf.unlock')}</p>
      <div className="cam" style={{ minHeight: 360 }}>
        {etat !== 'relecture' && <video ref={video} muted playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />}
        {etat === 'relecture' && essai && <video ref={apercu} src={essai.url} controls playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />}
        <div className="oval"></div>
        {etat === 'enregistre' && <div className="rec"><i></i> {t('vf.sf.rec')}</div>}
        {etat === 'enregistre' && (
          <div className="holo" aria-hidden="true">
            <div className="holo-teinte"></div>
            <div className="holo-balayage"></div>
            <div className="holo-cadre"></div>
            <svg className="holo-anneau" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" /><circle className="holo-progress" cx="60" cy="60" r="52" /></svg>
            <div className="holo-temps">{Math.max(1, Math.ceil(reste / 1000))}</div>
          </div>
        )}
        {geste && etat === 'enregistre' && <div className="gesture">{t.v(geste)}</div>}
      </div>
      {etat === 'intro' && <p className="sub">{t('vf.sf.intro')}</p>}
      {etat === 'intro' && <p className="small" style={{ fontWeight: 700 }}>{t('vf.needPhotoT')} <Link className="link" href="/verification/photos" style={{ fontSize: 'inherit' }}>{t('vf.addPhoto')}</Link></p>}
      {etat === 'relecture' && <p className="sub">{t('vf.sf.review')}</p>}
      {erreur && <div className="alert" role="alert">{erreur}</div>}
      {etat === 'intro' && <button className="btn gold" style={{ flex: 'none' }} onClick={commencer}>{t('vf.sf.cam')}</button>}
      {etat === 'relecture' && (
        <div className="row" style={{ gap: 12 }}>
          <button className="btn ghost" style={{ flex: 1 }} onClick={refaire}>{t('vf.sf.redo')}</button>
          <button className="btn gold" style={{ flex: 1 }} onClick={envoyer}>{t('vf.sf.send')}</button>
        </div>
      )}
      {etat === 'envoi' && <p className="sub" style={{ textAlign: 'center' }}>{t('vf.sf.sending')}</p>}
    <BarreMembre />
    </main>
  );
}
