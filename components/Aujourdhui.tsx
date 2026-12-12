'use client';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { dateUTC, defiDuJour, sondageDuJour, type Defi } from '@/lib/aujourdhui';
import { BoltIcon, CrownIcon, FlowerIcon, GiftIcon, SparklesIcon } from '@/components/Icons';

export type TopLigne = { id: string; prenom: string; age?: number | null; avatar?: string | null; likes: number; cadeaux: number };
type Resultats = { total: number; choix: Record<string, number>; moi: number | null };

/**
 * Carte « Aujourd'hui » insérée dans le Fil (après la première publication) : sondage express (un vote par membre et
 * par jour, résultats réels), défi du jour (ouvre le composeur avec la phrase déjà commencée) et top de la semaine
 * (les publications qui ont reçu le plus de fleurs et de cadeaux, calculé sur les publications affichées).
 * Les résultats du sondage ne sont lus que quand la carte arrive à l'écran.
 */
export function Aujourdhui({
  actif,
  top,
  onParticiper,
  onOuvrir,
}: {
  actif: boolean;
  top: TopLigne[];
  onParticiper: (defi: Defi) => void;
  onOuvrir: (id: string) => void;
}) {
  const t = useT();
  const i = t.lang === 'en' ? 1 : 0;
  const defi = defiDuJour();
  const sondage = sondageDuJour();
  const jour = dateUTC();
  const [res, setRes] = useState<Resultats | null>(null);
  const [vote, setVote] = useState<number | null>(null);
  const [erreur, setErreur] = useState(false);

  async function lire() {
    const { data, error } = await supabaseBrowser().rpc('sondage_resultats', { p_jour: jour });
    if (error || !data) { setErreur(true); return; }
    const r = data as unknown as Resultats;
    setRes({ total: Number(r.total ?? 0), choix: r.choix ?? {}, moi: typeof r.moi === 'number' ? r.moi : null });
    setErreur(false);
  }

  // Lu une fois, quand la carte arrive à l'écran ; en cas d'échec, on réessaie à la prochaine arrivée.
  useEffect(() => {
    if (actif && !res) void lire();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif]);

  async function voter(k: number) {
    if (vote !== null || !res) return;
    setVote(k);
    // Optimiste : ma réponse apparaît tout de suite, le total exact vient de la base.
    setRes({ total: res.total + 1, choix: { ...res.choix, [k]: (res.choix[String(k)] ?? 0) + 1 }, moi: k });
    const { error } = await supabaseBrowser().rpc('sondage_voter', { p_jour: jour, p_choix: k });
    setVote(null);
    if (error) { await lire(); return; } // jour changé à minuit ou compte inactif : on réaffiche la vérité
    void lire();
  }

  const total = res?.total ?? 0;
  const pct = (k: number) => (res && total > 0 ? Math.round(((res.choix[String(k)] ?? 0) / total) * 100) : 0);
  const affiche = res !== null && res.moi !== null; // résultats visibles après mon vote (ou si j'ai déjà voté aujourd'hui)
  const date = t.date(new Date(), { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="auj">
      <header className="auj-tete">
        <SparklesIcon size={14} />
        <span>{t('fil.auj')} · {date.charAt(0).toUpperCase() + date.slice(1)}</span>
      </header>

      <section className="auj-bloc" aria-label={t('fil.sondage')}>
        <h2><BoltIcon size={16} /> {t('fil.sondage')}</h2>
        <p className="auj-question">{sondage.question[i]}</p>
        <div className="auj-choix-liste">
          {sondage.choix.map((c, k) => {
            const moi = res?.moi === k;
            return (
              <button
                key={k}
                type="button"
                className={`auj-choix${moi ? ' moi' : ''}${vote === k ? ' vote' : ''}`}
                disabled={!res || res.moi !== null || vote !== null}
                aria-pressed={moi}
                onClick={() => void voter(k)}
              >
                {affiche && <span className="auj-barre" style={{ width: `${pct(k)}%` }} aria-hidden="true" />}
                <span className="auj-choix-txt">{c[i]}</span>
                {affiche && <b className="auj-pct">{pct(k)} %</b>}
              </button>
            );
          })}
        </div>
        <small className="auj-note">
          {erreur
            ? t('c.netErr')
            : affiche ? t.n('fil.sondageN', total)
            : res ? t('fil.sondageHint') : t('c.loading')}
        </small>
      </section>

      <section className="auj-bloc" aria-label={t('fil.defi')}>
        <h2><SparklesIcon size={16} /> {t('fil.defi')}</h2>
        <p className="auj-defi"><i aria-hidden="true">{defi.emoji}</i> {defi.titre[i]}</p>
        <button type="button" className="auj-cta" onClick={() => onParticiper(defi)}>
          {t('fil.defiGo')}
        </button>
        <small className="auj-note">{t('fil.defiHint')}</small>
      </section>

      <section className="auj-bloc" aria-label={t('fil.top')}>
        <h2><CrownIcon size={16} /> {t('fil.top')}</h2>
        {top.length ? (
          <ul className="auj-top">
            {top.map((x, k) => (
              <li key={x.id}>
                <button type="button" onClick={() => onOuvrir(x.id)} aria-label={t('fil.seePost', { name: x.prenom })}>
                  <span className="auj-rang">{k + 1}</span>
                  <span className="fil-av auj-av" aria-hidden="true">
                    {x.avatar
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={x.avatar} alt="" />
                      : x.prenom.trim().charAt(0).toUpperCase() || '♥'}
                  </span>
                  <span className="auj-top-txt">
                    <b>{x.prenom}{x.age ? `, ${x.age}` : ''}</b>
                    <small>
                      <FlowerIcon filled size={13} /> {x.likes}{x.cadeaux > 0 && <> · <GiftIcon size={13} /> {x.cadeaux}</>}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <small className="auj-note auj-top-vide">{t('fil.topVide')}</small>
        )}
        <small className="auj-note">{t('fil.topHint')}</small>
      </section>
    </div>
  );
}
