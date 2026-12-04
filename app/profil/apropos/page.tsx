'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { ChampMetier } from '@/components/ChampMetier';
import { ProfilShell } from '@/components/ProfilShell';
import { ETUDES, LANGUES, SITUATIONS_PRO } from '@/lib/profile';
import { sauverEtape } from '@/lib/save';
import { useT } from '@/components/I18n';
import { BriefcaseIcon, CapIcon } from '@/components/Icons';

export default function APropos() {
  const router = useRouter();
  const t = useT();
  const [bio, setBio] = useState('');
  const [profession, setProfession] = useState('');
  const [taille, setTaille] = useState('');
  const [etudes, setEtudes] = useState('');
  const [situationPro, setSituationPro] = useState('');
  const [langues, setLangues] = useState<string[]>(['Français']);
  const [erreur, setErreur] = useState<string>();
  const [envoi, setEnvoi] = useState(false);

  async function suite(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur(undefined);
    const err = await sauverEtape(
      2,
      { bio, profession, taille_cm: taille ? Number(taille) : undefined, etudes: etudes || null, situation_pro: situationPro || null, langues },
      router.push,
    );
    setEnvoi(false);
    if (err) return setErreur(err);
    // Page de complétion facultative : on revient au dossier de vérification plutôt qu'à l'étape suivante d'un parcours.
    router.push('/verification');
  }

  return (
    <ProfilShell step={2} back="/verification">
      <form onSubmit={suite} className="col" style={{ gap: 12 }}>
        <div className="field">
          <label className="lbl" htmlFor="bio">{t('pf.word')}</label>
          <textarea id="bio" className="in" maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} placeholder={t('pf.wordPh')} />
          <span className="hint" style={{ textAlign: 'right' }}>{bio.length} / 300</span>
        </div>
        <div className="field"><label className="lbl lbl-ico" htmlFor="metier"><span className="ico"><BriefcaseIcon size={15} /></span>{t('ed.job')}</label><ChampMetier id="metier" value={profession} onChange={setProfession} /></div>
        <div className="field">
          <label className="lbl" htmlFor="situation_pro">{t('ed.workStatus')} <span className="small">· {t('c.optional')}</span></label>
          <select id="situation_pro" className="in" value={situationPro} onChange={(e) => setSituationPro(e.target.value)}>
            <option value="">{t('pf.choose')}</option>
            {SITUATIONS_PRO.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}
          </select>
        </div>
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <div className="field" style={{ flex: 1 }}><label className="lbl" htmlFor="taille">{t('ed.height')}</label><input id="taille" className="in" type="number" inputMode="numeric" min={120} max={230} value={taille} onChange={(e) => setTaille(e.target.value)} placeholder="168" /></div>
          <div className="field" style={{ flex: 1 }}>
            <label className="lbl lbl-ico" htmlFor="etudes"><span className="ico"><CapIcon size={15} /></span>{t('ed.studies')}</label>
            <select id="etudes" className="in" value={etudes} onChange={(e) => setEtudes(e.target.value)}>
              <option value="">{t('pf.choose')}</option>
              {ETUDES.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}
            </select>
          </div>
        </div>
        <div className="field"><span className="lbl">{t('ed.langs')}</span><Chips options={LANGUES} value={langues} onChange={setLangues} /></div>
        {erreur && <div className="alert" role="alert">{erreur}</div>}
        <button className="btn" style={{ flex: 'none' }} type="submit" disabled={envoi}>{envoi ? t('c.saving') : t('c.continue')}</button>
      </form>
    </ProfilShell>
  );
}
