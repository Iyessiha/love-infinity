'use client';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/I18n';
import { MicIcon, MsgIcon, PlayIcon, TrashIcon } from '@/components/Icons';
import { QUESTIONS_VOCALES, type QuestionVocale } from '@/lib/profile';

const BARRES = [38, 66, 52, 88, 72, 44, 94, 62, 80, 48, 92, 58, 74, 42, 68, 50];

function formatDuree(ms?: number | null): string {
  const sec = Math.max(1, Math.min(15, Math.round((ms ?? 6000) / 1000)));
  return `0:${String(sec).padStart(2, '0')}`;
}

/** Carte joueuse « Sa voix · 15 s » affichée sur FicheProfil (avec bouton optionnel de réaction contextuelle). */
export function LecteurVocalProfil({
  url,
  ms,
  question,
  onReagir,
}: {
  url: string;
  ms?: number | null;
  question?: string | null;
  onReagir?: () => void;
}) {
  const t = useT();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [lecture, setLecture] = useState(false);
  const [prog, setProg] = useState(0);

  useEffect(() => {
    setLecture(false);
    setProg(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    return () => {
      audioRef.current?.pause();
    };
  }, [url]);

  const basculer = () => {
    if (!audioRef.current) {
      const a = new Audio(url);
      a.onended = () => {
        setLecture(false);
        setProg(0);
      };
      a.ontimeupdate = () => {
        const dur = a.duration && Number.isFinite(a.duration) ? a.duration : (ms ?? 6000) / 1000;
        setProg(dur > 0 ? Math.min(1, a.currentTime / dur) : 0);
      };
      audioRef.current = a;
    }
    const a = audioRef.current;
    if (lecture) {
      a.pause();
      setLecture(false);
    } else {
      a.play()
        .then(() => setLecture(true))
        .catch(() => setLecture(false));
    }
  };

  const cleQ = question && (QUESTIONS_VOCALES as readonly string[]).includes(question) ? question : 'voix';
  const nbActives = Math.round(prog * BARRES.length);

  return (
    <div className={`fp-vocal${lecture ? ' en-cours' : ''}`}>
      <div className="fp-vocal-entete">
        <span className="fp-vocal-tag">
          <MicIcon size={13} /> {t('voc.title')}
        </span>
        {onReagir && (
          <button type="button" className="fp-react-btn" onClick={onReagir}>
            <MsgIcon size={12} /> {t('react.voice')}
          </button>
        )}
      </div>
      <p className="fp-vocal-q">« {t(`voc.q.${cleQ}`)} »</p>
      <div className="fp-vocal-ctrl">
        <button
          type="button"
          className="fp-vocal-play"
          onClick={basculer}
          aria-label={lecture ? t('voc.pause') : t('voc.listen')}
        >
          {lecture ? (
            <span className="fp-vocal-pause" aria-hidden />
          ) : (
            <PlayIcon size={16} />
          )}
        </button>
        <div className="fp-vocal-onde" aria-hidden>
          {BARRES.map((h, i) => (
            <span
              key={i}
              className={lecture && i <= nbActives ? 'on' : ''}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
        <span className="fp-vocal-tps">{formatDuree(ms)}</span>
      </div>
    </div>
  );
}

function choisirMimeAudio(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidats = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
  for (const c of candidats) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(c)) return c;
  }
  return '';
}

/** Studio d'enregistrement vocal de 15 s intégré à /moi/modifier. */
export function EditeurVocalProfil({
  initialUrl,
  initialMs,
  initialQuestion,
}: {
  initialUrl?: string | null;
  initialMs?: number | null;
  initialQuestion?: string | null;
}) {
  const t = useT();
  const [url, setUrl] = useState<string | null>(initialUrl ?? null);
  const [ms, setMs] = useState<number>(initialMs ?? 6000);
  const [question, setQuestion] = useState<QuestionVocale>(
    initialQuestion && (QUESTIONS_VOCALES as readonly string[]).includes(initialQuestion)
      ? (initialQuestion as QuestionVocale)
      : 'sourire',
  );
  const [enCours, setEnCours] = useState(false);
  const [secEcoul, setSecEcoul] = useState(0);
  const [envoi, setEnvoi] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const debutRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const nettoyerFlux = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  };

  useEffect(() => () => nettoyerFlux(), []);

  const arreterEtPublier = () => {
    if (recRef.current && recRef.current.state === 'recording') {
      recRef.current.stop();
    }
  };

  const demarrer = async () => {
    setErr(null);
    setMsg(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErr(t('voc.micErr'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = choisirMimeAudio();
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const morceaux: BlobPart[] = [];

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) morceaux.push(ev.data);
      };

      rec.onstop = async () => {
        const duree = Math.max(1000, Math.min(15000, Date.now() - debutRef.current));
        setEnCours(false);
        nettoyerFlux();

        const typeFinal = (rec.mimeType || mime || 'audio/webm').split(';')[0];
        const blob = new Blob(morceaux, { type: typeFinal });
        if (blob.size < 400) return;

        setEnvoi(true);
        const fd = new FormData();
        fd.append('audio', blob, 'vocal');
        fd.append('ms', String(duree));
        fd.append('question', question);

        try {
          const r = await fetch('/api/profile/vocal', { method: 'POST', body: fd });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.ok) {
            setErr(j.message ?? t('err.save'));
          } else {
            setUrl(j.url ?? URL.createObjectURL(blob));
            setMs(j.ms ?? duree);
            setMsg(t('voc.saved'));
          }
        } catch {
          setErr(t('err.network'));
        } finally {
          setEnvoi(false);
        }
      };

      debutRef.current = Date.now();
      setSecEcoul(0);
      setEnCours(true);
      rec.start();
      recRef.current = rec;

      timerRef.current = setInterval(() => {
        const s = Math.floor((Date.now() - debutRef.current) / 1000);
        setSecEcoul(Math.min(15, s));
        if (Date.now() - debutRef.current >= 15000) {
          arreterEtPublier();
        }
      }, 250);
    } catch {
      nettoyerFlux();
      setErr(t('voc.micErr'));
    }
  };

  const supprimer = async () => {
    setErr(null);
    setMsg(null);
    setEnvoi(true);
    try {
      const r = await fetch('/api/profile/vocal', { method: 'DELETE' });
      if (r.ok) {
        setUrl(null);
        setMsg(t('voc.deleted'));
      }
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="voc-studio">
      <div className="voc-studio-head">
        <h3><MicIcon size={18} /> {t('voc.editTitle')}</h3>
        <p className="small">{t('voc.editSub')}</p>
      </div>

      <div className="chips" role="radiogroup" aria-label={t('voc.editTitle')}>
        {QUESTIONS_VOCALES.map((q) => (
          <button
            key={q}
            type="button"
            className={`chip${question === q ? ' on' : ''}`}
            disabled={enCours || envoi}
            onClick={() => setQuestion(q)}
          >
            {t(`voc.q.${q}`)}
          </button>
        ))}
      </div>

      {url && !enCours && (
        <div className="voc-apercu">
          <LecteurVocalProfil url={url} ms={ms} question={question} />
        </div>
      )}

      <div className="voc-actions">
        {!enCours ? (
          <button type="button" className="btn btn-primary" disabled={envoi} onClick={demarrer}>
            <MicIcon size={16} /> {envoi ? t('voc.saving') : t('voc.rec')}
          </button>
        ) : (
          <button type="button" className="btn btn-primary voc-btn-stop" onClick={arreterEtPublier}>
            <span className="voc-point-rec" aria-hidden /> {t('voc.stop')} · {secEcoul}/15 s
          </button>
        )}

        {url && !enCours && (
          <button type="button" className="btn btn-ghost" disabled={envoi} onClick={supprimer}>
            <TrashIcon size={15} /> {t('voc.delete')}
          </button>
        )}
      </div>

      {msg && <p className="ok small" role="status">{msg}</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
