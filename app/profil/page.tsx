'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { listePays } from '@/lib/pays';
import { ChampVille } from '@/components/ChampVille';
import { Check, GlobeIcon, PinIcon } from '@/components/Icons';
import { Chips } from '@/components/Chips';
import { ProfilShell } from '@/components/ProfilShell';
import { sauverEtape } from '@/lib/save';
import { INTENTIONS } from '@/lib/profile';
import { useT } from '@/components/I18n';

const GENRES = [['homme', 'Un homme'], ['femme', 'Une femme']] as const;

export default function Bases() {
  const router = useRouter();
  const t = useT();
  const [f, setF] = useState({ prenom: '', nom: '', birth_date: '', ville: '', pays: 'CI', genre: '' as '' | 'homme' | 'femme', recherche: '' as '' | 'homme' | 'femme', intention: '' });
  const [erreur, setErreur] = useState<string>();
  const [envoi, setEnvoi] = useState(false);
  const [charge, setCharge] = useState(false);
  // Ce qui a déjà été répondu pendant l'inscription (genre, rencontre, intention, lieu) se résume en une ligne
  // « déjà précisé » : le membre ne voit que ce qui manque et peut rouvrir ces champs pour les modifier.
  const [modifier, setModifier] = useState(false);
  const liste = listePays(t.lang);
  // Le formulaire se pré-remplit avec ce que le membre a déjà répondu (parcours d'inscription comprise) : il ne
  // complète que ce qui manque (typiquement son nom). Le pays par défaut reste celui du numéro saisi avant.
  useEffect(() => {
    supabaseBrowser().auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await supabaseBrowser()
        .from('profiles')
        .select('prenom, nom, birth_date, ville, pays, genre, recherche, intention')
        .eq('id', data.user.id)
        .maybeSingle();
      if (!p) return;
      const genre = p.genre === 'homme' || p.genre === 'femme' ? p.genre : null;
      const recherche = p.recherche === 'homme' || p.recherche === 'femme' ? p.recherche : null;
      const intention = p.intention === 'relation_serieuse' || p.intention === 'mariage' || p.intention === 'amitie' || p.intention === 'decouverte' ? p.intention : null;
      setF((s) => ({
        ...s,
        prenom: p.prenom ?? s.prenom,
        nom: p.nom ?? s.nom,
        birth_date: p.birth_date ?? s.birth_date,
        ville: p.ville ?? s.ville,
        pays: p.pays ?? s.pays,
        genre: genre ?? s.genre,
        recherche: recherche ?? s.recherche,
        intention: intention ?? s.intention,
      }));
    }).catch(() => {}).finally(() => setCharge(true));
  }, []);
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const libelle = (opts: readonly (readonly string[])[], v: string) => opts.find((o) => o[0] === v)?.[1] ?? '';
  const nomPays = [...liste.tete, ...liste.reste].find((c) => c.code === f.pays)?.nom ?? f.pays;
  const choixFaits = charge && !modifier && Boolean(f.genre && f.recherche && f.intention);
  const lieuFait = charge && !modifier && Boolean(f.ville && f.pays);
  const resumeChoix = [libelle(GENRES, f.genre), libelle(GENRES, f.recherche), libelle(INTENTIONS, f.intention)].filter(Boolean).join(' · ');
  const boutonModifier = <button type="button" className="link" style={{ flex: 'none', fontSize: 14, background: 'none', border: 0, padding: 0, cursor: 'pointer' }} onClick={() => setModifier(true)}>{t('pf.edit')}</button>;
  const pret = f.prenom.length > 1 && f.nom.length > 1 && f.birth_date && f.ville && f.genre && f.recherche && f.intention !== '';

  async function suite(e: React.FormEvent) {
    e.preventDefault();
    if (!pret || envoi) return;
    setEnvoi(true);
    setErreur(undefined);
    // Dernière étape obligatoire avant les photos : l'identité et « ce que je cherche » partent ensemble.
    const err = await sauverEtape(1, f, router.push);
    setEnvoi(false);
    if (err) return setErreur(err);
    router.push('/verification');
  }

  return (
    <ProfilShell step={1}>
      <p className="sub" style={{ fontSize: 14, marginTop: -4 }}>{t('pf.privNote')}</p>
      <form onSubmit={suite} className="col" style={{ gap: 12 }}>
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <div className="field" style={{ flex: 1 }}><label className="lbl" htmlFor="prenom">{t('pf.first')}</label><input id="prenom" className="in" value={f.prenom} onChange={(e) => set('prenom')(e.target.value)} autoComplete="given-name" /></div>
          <div className="field" style={{ flex: 1 }}><label className="lbl" htmlFor="nom">{t('pf.last')}</label><input id="nom" className="in" value={f.nom} onChange={(e) => set('nom')(e.target.value)} autoComplete="family-name" /></div>
        </div>
        <span className="hint" style={{ marginTop: -6 }}>{t('pf.nameHint')}</span>
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <div className="field" style={{ flex: 1 }}><label className="lbl" htmlFor="naiss">{t('pf.birth')}</label><input id="naiss" className="in" type="date" value={f.birth_date} onChange={(e) => set('birth_date')(e.target.value)} autoComplete="bday" /></div>
          {!lieuFait && (
          <div className="field" style={{ flex: 1 }}><label className="lbl lbl-ico" htmlFor="pays"><span className="ico"><GlobeIcon size={15} /></span>{t('pf.country')}</label>
            <select id="pays" className="in" value={f.pays} onChange={(e) => set('pays')(e.target.value)} autoComplete="country">
              {liste.tete.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
              <option disabled>──────────</option>
              {liste.reste.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
            </select></div>
          )}
        </div>
        {lieuFait && (
          <div className="card row" style={{ gap: 10, padding: '12px 14px' }}>
            <span style={{ color: 'var(--ok)', flex: 'none' }}><Check size={16} /></span>
            <div className="small" style={{ flex: 1, minWidth: 0 }}><b style={{ color: 'var(--accent)' }}>{t('pf.known')}</b><br />{f.ville} · {nomPays}</div>
            {boutonModifier}
          </div>
        )}
        {!lieuFait && (
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <div className="field" style={{ flex: 1 }}>
            <label className="lbl lbl-ico" htmlFor="ville"><span className="ico"><PinIcon size={15} /></span>{t('pf.city')}</label>
            <ChampVille id="ville" pays={f.pays} value={f.ville} onChange={set('ville')} placeholder={t('pf.cityPh')} />
          </div>
        </div>
        )}
        <span className="hint" style={{ marginTop: -6 }}>{t('pf.ageHint')}</span>
        {choixFaits ? (
          <div className="card row" style={{ gap: 10, padding: '12px 14px' }}>
            <span style={{ color: 'var(--ok)', flex: 'none' }}><Check size={16} /></span>
            <div className="small" style={{ flex: 1, minWidth: 0 }}><b style={{ color: 'var(--accent)' }}>{t('pf.known')}</b><br />{resumeChoix}</div>
            {boutonModifier}
          </div>
        ) : (<>
        <div className="field"><span className="lbl">{t('pf.iam')}</span><Chips options={GENRES} value={f.genre || undefined} onChange={set('genre')} /></div>
        <div className="field"><span className="lbl">{t('pf.meet')}</span><Chips options={GENRES} value={f.recherche || undefined} onChange={set('recherche')} /></div>
        <div className="field"><span className="lbl">{t('ed.looking')}</span><Chips options={INTENTIONS} value={f.intention || undefined} onChange={set('intention')} /><span className="hint">{t('pf.intentHint')}</span></div>
        </>)}
        <span className="hint">{t('pf.photosHint')}</span>
        {erreur && <div className="alert" role="alert">{erreur}</div>}
        <button className="btn" style={{ flex: 'none' }} type="submit" disabled={!pret || envoi}>{envoi ? t('c.saving') : t('c.continue')}</button>
      </form>
    </ProfilShell>
  );
}
