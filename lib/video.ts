'use client';

/**
 * Vidéos publiées par les membres (stories 24 h, posts du Fil 7 j).
 * Durée maximale : DUREE_MAX secondes. Une vidéo plus longue est publiée sur ses DUREE_MAX premières
 * secondes seulement, découpée et ré-encodée dans le navigateur (canvas + MediaRecorder, sans
 * dépendance ni passage serveur) ; une vidéo plus lourde que MAX_VIDEO est ré-encodée de la même
 * façon (720p, ~2 Mb/s : une minute ≈ 15 Mo). Les autres fichiers partent tels quels.
 */
export const DUREE_MAX = 60;
/** Poids maximum accepté par le bucket `clips` (migration 0065 : 50 Mo). */
export const MAX_VIDEO = 50 * 1024 * 1024;
/** Ré-encodage : 720p au plus, 30 images/s, ~2 Mb/s en 720p (1,2 Mb/s en dessous), son 64 kb/s. */
const COTE_MAX = 720;
const IMAGES_PAR_SECONDE = 30;

/** Durée d'un fichier vidéo en secondes (métadonnées uniquement). Rejette si le navigateur ne sait pas le lire. */
export function dureeVideo(f: Blob): Promise<number> {
  return new Promise((ok, ko) => {
    const v = document.createElement('video');
    const u = URL.createObjectURL(f);
    v.preload = 'metadata';
    v.onloadedmetadata = () => { URL.revokeObjectURL(u); ok(v.duration); };
    v.onerror = () => { URL.revokeObjectURL(u); ko(new Error('video')); };
    v.src = u;
  });
}

export type VideoPrete = { blob: Blob; rogee: boolean } | { erreur: 'st.errLong' | 'st.errBig' };

/**
 * Vidéo prête à envoyer : telle quelle si elle tient dans la durée et le poids, sinon ré-encodée
 * (découpée à DUREE_MAX). `erreur` = le navigateur n'a pas su la préparer, avec le message à afficher.
 */
export async function preparerVideo(f: File, onProgress?: (ratio: number) => void): Promise<VideoPrete> {
  const d = await dureeVideo(f);
  // Durée inconnue (NaN, Infinity sur certains WebM) : on traite comme une vidéo longue, le découpage s'arrête à la fin réelle.
  const longue = !(d <= DUREE_MAX);
  const lourde = f.size > MAX_VIDEO;
  if (!longue && !lourde) return { blob: f, rogee: false };
  const blob = await rognerVideo(f, DUREE_MAX, onProgress);
  if (!blob) return { erreur: longue ? 'st.errLong' : 'st.errBig' };
  return { blob, rogee: true };
}

/** Extension du fichier envoyé, d'après son type MIME (mp4 par défaut). */
export const extVideo = (type: string) => (type.includes('webm') ? 'webm' : type.includes('quicktime') ? 'mov' : 'mp4');

function mimeVideo(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  // MP4 (H.264 + AAC) quand l'encodeur le propose (Safari, Chrome récent) : lisible partout ; sinon WebM.
  const candidats = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return candidats.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

/** Dimensions de sortie : côté long de 720 px au plus, dimensions paires (macrosblocs H.264). */
function cotes(largeur: number, hauteur: number): [number, number] {
  const k = Math.min(1, COTE_MAX / Math.max(largeur || COTE_MAX, hauteur || COTE_MAX));
  return [Math.max(2, Math.round((largeur * k) / 2) * 2), Math.max(2, Math.round((hauteur * k) / 2) * 2)];
}

/**
 * Contexte audio utilisable sans geste récent (Chrome et Firefox : activation persistante après le
 * clic sur « + » / « Publier »), sinon `null` (Safari hors geste : le contexte resterait suspendu).
 */
async function contexteAudio(): Promise<AudioContext | null> {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    const ac = new AC();
    if (ac.state === 'suspended') await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 800))]);
    if (ac.state === 'running') return ac;
    void ac.close();
  } catch { /* on retombera sur captureStream() */ }
  return null;
}

/**
 * Ré-encode la vidéo en n'en gardant que les `max` premières secondes : lecture dans un <video> hors écran,
 * images dessinées sur un canvas (flux capturé à 30 i/s), et le son par l'une de ces deux voies :
 *  • graphe Web Audio (Chrome, Firefox) : la sortie de l'élément est détournée dans le graphe, rien ne sort
 *    des haut-parleurs — volume et muet n'y sont pour rien ;
 *  • captureStream() (Safari, navigateurs anciens) : lecture en muet, le flux capturé garde le son d'origine
 *    (piqué avant l'application du volume).
 * L'utilisateur n'entend rien, la sortie a le son. Retourne `null` si le navigateur ne sait pas faire
 * (pas de MediaRecorder / captureStream) ou si ça échoue.
 */
export async function rognerVideo(f: Blob, max = DUREE_MAX, onProgress?: (ratio: number) => void): Promise<Blob | null> {
  const mime = mimeVideo();
  if (!mime || typeof HTMLCanvasElement.prototype.captureStream !== 'function') return null;
  let ac: AudioContext | null = null;
  const url = URL.createObjectURL(f);
  const v = document.createElement('video');
  v.playsInline = true;
  v.preload = 'auto';
  v.muted = true;
  v.setAttribute('muted', '');
  try {
    await new Promise<void>((ok, ko) => {
      v.onloadedmetadata = () => ok();
      v.onerror = () => ko(new Error('video'));
      v.src = url;
    });
    // Premières images décodables : sans elles, le canvas commence noir.
    await new Promise<void>((ok) => {
      if (v.readyState >= 3) return ok();
      const fin = () => ok();
      v.addEventListener('canplay', fin, { once: true });
      setTimeout(fin, 6000);
    });

    const [largeur, hauteur] = cotes(v.videoWidth, v.videoHeight);
    const canvas = document.createElement('canvas');
    canvas.width = largeur;
    canvas.height = hauteur;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return null;
    ctx.drawImage(v, 0, 0, largeur, hauteur);
    const flux = canvas.captureStream(IMAGES_PAR_SECONDE);

    ac = await contexteAudio();
    let piste: MediaStreamTrack | null = null;
    if (ac) {
      try {
        const source = ac.createMediaElementSource(v);
        const sortie = ac.createMediaStreamDestination();
        source.connect(sortie); // pas de connexion vers ac.destination : rien n'est entendu
        piste = sortie.stream.getAudioTracks()[0] ?? null;
      } catch { piste = null; }
    }
    if (piste) {
      v.muted = false; // le muet couperait aussi l'entrée du graphe
    } else {
      // captureStream() (Chrome, Safari) ou mozCaptureStream() (Firefox) : absents de lib.dom selon la version de TS.
      const capturable = v as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream };
      const source = capturable.captureStream?.() ?? capturable.mozCaptureStream?.();
      piste = source?.getAudioTracks()[0] ?? null;
    }
    if (piste) flux.addTrack(piste);

    const debit = largeur * hauteur >= 1280 * 720 ? 2_000_000 : 1_200_000;
    const rec = new MediaRecorder(flux, { mimeType: mime, videoBitsPerSecond: debit, audioBitsPerSecond: 64_000 });
    const morceaux: BlobPart[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
    const terminee = new Promise<Blob>((ok) => { rec.onstop = () => ok(new Blob(morceaux, { type: mime.split(';')[0] })); });

    let fini = false;
    v.addEventListener('ended', () => { fini = true; });
    rec.start(500);
    try {
      await v.play();
    } catch {
      // Lecture avec son refusée (navigateur exigeant un geste récent) : on retente en muet, au moins la vidéo.
      v.muted = true;
      await v.play();
    }
    await new Promise<void>((ok) => {
      const garde = setTimeout(() => { fini = true; ok(); }, max * 3000); // vidéo qui bloque : on ne reste pas bloqué
      const image = () => {
        if (fini || v.currentTime >= max) { clearTimeout(garde); fini = true; return ok(); }
        ctx.drawImage(v, 0, 0, largeur, hauteur);
        onProgress?.(Math.min(1, v.currentTime / max));
        requestAnimationFrame(image);
      };
      image();
    });
    v.pause();
    onProgress?.(1);
    await new Promise((r) => setTimeout(r, 300)); // laisse l'encodeur vider ses dernières images
    rec.stop();
    const blob = await terminee;
    return blob.size > 0 ? blob : null;
  } catch {
    return null;
  } finally {
    v.pause();
    v.removeAttribute('src');
    URL.revokeObjectURL(url);
    void ac?.close();
  }
}
