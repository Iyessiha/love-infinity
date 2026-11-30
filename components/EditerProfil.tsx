'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Chips } from '@/components/Chips';
import { ChampMetier } from '@/components/ChampMetier';
import { ENFANTS, ETUDES, FREQ, INTENTIONS, INTERETS, LANGUES, RELIGIONS } from '@/lib/profile';
import { sauverEtape } from '@/lib/save';
import { GestionPhotos, type PhotoItem } from '@/components/GestionPhotos';
import { useT } from '@/components/I18n';
import { StyleProfil, type Prompt, type StyleHandle } from '@/components/StyleProfil';
import { ModifierLieu } from '@/components/ModifierLieu';
import { supabaseBrowser } from '@/lib/supabase/client';

type Init = { pays: string; ville: string; bio: string; profession: string; taille: string; etudes: string; langues: string[]; intention: string; enfants: string; tabac: string; alcool: string; religion: string; interets: string[] };

export function EditerProfil({ userId, init, photos, theme, prompts, premium }: { userId: string; init: Init; photos: PhotoItem[]; theme: string; prompts: Prompt[]; premium: boolean }) {
  const router = useRouter();
  const t = useT();
  const [f, setF] = useState<Init>({
    ...init,
    langues: init.langues.filter((x) => (LANGUES as readonly string[]).includes(x)),
    interets: init.interets.filter((x) => (INTERETS as readonly string[]).includes(x)),
    etudes: (ETUDES as readonly string[]).includes(init.etudes) ? init.etudes : '',
  });
  const [pays, setPays] = useState(init.pays);
  const [ville, setVille] = useState(init.ville);
  const lieuChange = pays !== init.pays || ville.trim() !== init.ville;
  const styleRef = useRef<StyleHandle>(null);
  const [erreur, setErreur] = useState<string>();
  const [ok, setOk] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const set = <K extends keyof Init>(k: K) => (v: Init[K]) => { setOk(false); setF((s) => ({ ...s, [k]: v })); };
  const pret = f.intention && f.enfants;

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!pret || envoi) return;
    setEnvoi(true); setErreur(undefined); setOk(false);
    const e2 = await sauverEtape(2, { bio: f.bio, profession: f.profession, taille_cm: f.taille ? Number(f.taille) : undefined, etudes: f.etudes || undefined, langues: f.langues }, router.push);
    const e3 = e2 ?? await sauverEtape(3, { intention: f.intention, enfants: f.enfants, tabac: f.tabac, alcool: f.alcool, religion: f.religion, interets: f.interets }, router.push);
    let lieuOk = true;
    if (!e3 && lieuChange) {
      if (ville.trim().length < 2) { setEnvoi(false); return setErreur(t('c.actionErr')); }
      const { error } = await supabaseBrowser().from('profiles').update({ pays, ville: ville.trim() }).eq('id', userId);
      lieuOk = !error;
    }
    const styleOk = !e3 ? await styleRef.current?.sauver() : true;
    setEnvoi(false);
    if (e3) return setErreur(e3);
    if (!lieuOk) return setErreur(t('c.actionErr'));
    if (styleOk === false) return setErreur(t('sty.err'));
    setOk(true);
    router.refresh();
  }

  return (
    <div className="ed-pro">
    <form className="ed" onSubmit={enregistrer}>
      <details className="ed-acc" open><summary className="ed-sum"><span className="ed-sum-t">{t('ed.photos')}</span><span className="ed-sum-v">{`${photos.length} / 6`}</span></summary>
        <GestionPhotos items={photos} />
        <Link className="cta ghost" style={{ height: 46, fontSize: 15 }} href="/verification">{t('ed.managePhotos')}</Link>
      </details>

      <details className="ed-acc" open><summary className="ed-sum"><span className="ed-sum-t">{t('ed.secAbout')}</span><span className="ed-sum-v">{f.bio ? (f.bio.length > 48 ? f.bio.slice(0, 48) + '…' : f.bio) : t('ed.unset')}</span></summary>
        <div>
          <label className="lib" htmlFor="bio">{t('ed.bio')}</label>
          <textarea id="bio" className="zone" maxLength={300} value={f.bio} onChange={(e) => set('bio')(e.target.value)} placeholder={t('ed.bioPh')} />
          <span className="small ed-compte">{f.bio.length} / 300</span>
        </div>
        <div className="rang">
          <div><label className="lib" htmlFor="metier">{t('ed.job')}</label><ChampMetier id="metier" className="zone" value={f.profession} onChange={set('profession')} /></div>
          <div><label className="lib" htmlFor="taille">{t('ed.height')}</label><input id="taille" className="zone" type="number" inputMode="numeric" min={120} max={230} value={f.taille} onChange={(e) => set('taille')(e.target.value)} /></div>
        </div>
        <div><label className="lib" htmlFor="etudes">{t('ed.studies')}</label>
          <select id="etudes" className="zone" value={f.etudes} onChange={(e) => set('etudes')(e.target.value)}><option value="">{t('ed.unset')}</option>{ETUDES.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}</select></div>
        <div><span className="lib">{t('ed.langs')}</span><div className="ed-chips"><Chips options={LANGUES} value={f.langues} onChange={set('langues')} /></div></div>
      </details>

      <ModifierLieu pays={pays} ville={ville} onPays={(v) => { setOk(false); setPays(v); }} onVille={(v) => { setOk(false); setVille(v); }} />

      <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('ed.secLooking')}</span><span className="ed-sum-v">{f.intention ? t.v(f.intention) : t('ed.unset')}</span></summary>
        <div><span className="lib">{t('ed.looking')}</span><div className="ed-chips"><Chips options={INTENTIONS} value={f.intention || undefined} onChange={set('intention')} /></div></div>
        <div><span className="lib">{t('ed.kids')}</span><div className="ed-chips"><Chips options={ENFANTS} value={f.enfants || undefined} onChange={set('enfants')} /></div></div>
      </details>

      <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('ed.secLife')}</span><span className="ed-sum-v">{`${t.v(f.tabac)} · ${t.v(f.alcool)}`}</span></summary>
        <div className="rang">
          <div><label className="lib" htmlFor="tabac">{t('ed.tobacco')}</label><select id="tabac" className="zone" value={f.tabac} onChange={(e) => set('tabac')(e.target.value)}>{FREQ.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}</select></div>
          <div><label className="lib" htmlFor="alcool">{t('ed.alcohol')}</label><select id="alcool" className="zone" value={f.alcool} onChange={(e) => set('alcool')(e.target.value)}>{FREQ.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}</select></div>
        </div>
        <div><span className="lib">{t('ed.religion')} <span className="small">· {t('c.optional')}</span></span><div className="ed-chips"><Chips options={RELIGIONS} value={f.religion} onChange={set('religion')} /></div></div>
      </details>

      <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('ed.secInterests')}</span><span className="ed-sum-v">{`${f.interets.length} / 5`}</span></summary>
        <div className="ed-chips"><Chips options={INTERETS} value={f.interets} onChange={set('interets')} max={5} /></div>
      </details>

      {erreur && <div className="erreur" role="alert">{erreur}</div>}
      {ok && <div className="ok-msg" role="status">{t('ed.saved')}</div>}
      <StyleProfil ref={styleRef} theme={theme} prompts={prompts} premium={premium} />
      <div className="ed-barre"><button className="cta" type="submit" disabled={!pret || envoi}>{envoi ? t('c.saving') : t('c.save')}</button></div>
    </form>
    </div>
  );
}
