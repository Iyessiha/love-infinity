'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { Chips } from '@/components/Chips';
import { ChampMetier } from '@/components/ChampMetier';
import { ENFANTS, ENFANTS_NB, ETUDES, FREQ, INTENTIONS, INTERETS, LANGUES, PREMIERS_RDV, RELIGIONS, SITUATIONS_PRO, STYLES_VIE, TYPES_LIEU, type LieuFavori } from '@/lib/profile';
import { listePays, nomPays } from '@/lib/pays';
import { sauverEtape } from '@/lib/save';
import { GestionPhotos, type PhotoItem } from '@/components/GestionPhotos';
import { useT } from '@/components/I18n';
import { StyleProfil, type Prompt, type StyleHandle } from '@/components/StyleProfil';
import { ModifierLieu } from '@/components/ModifierLieu';
import { LockIcon } from '@/components/Icons';
import { EditeurVocalProfil } from '@/components/VocalProfil';
import { supabaseBrowser } from '@/lib/supabase/client';

type Init = {
  pays: string; ville: string; bio: string; profession: string; taille: string; etudes: string;
  situation_pro?: string;
  langues: string[]; intention: string; enfants: string; enfants_nb?: string; tabac: string; alcool: string; religion: string; interets: string[];
  style_vie?: string; premier_rdv?: string; musique?: string; lieux_favoris?: LieuFavori[];
  origine_pays?: string; sejour_pays?: string; sejour_ville?: string; sejour_fin?: string;
  vocal_url?: string | null; vocal_ms?: number | null; vocal_question?: string | null;
};

export function EditerProfil({ userId, init, photos, theme, prompts, premium, niveau = 0 }: { userId: string; init: Init; photos: PhotoItem[]; theme: string; prompts: Prompt[]; premium: boolean; niveau?: number }) {
  // Racines & prochain séjour : réservés aux profils certifiés (pièce d'identité validée, niveau 3).
  const certifie = niveau >= 3;
  const router = useRouter();
  const t = useT();
  const lang = t.lang;
  const { tete: paysPrio, reste: paysReste } = useMemo(() => listePays(lang), [lang]);

  const [f, setF] = useState<Init>({
    ...init,
    langues: init.langues.filter((x) => (LANGUES as readonly string[]).includes(x)),
    interets: init.interets.filter((x) => (INTERETS as readonly string[]).includes(x)),
    etudes: (ETUDES as readonly string[]).includes(init.etudes) ? init.etudes : '',
    situation_pro: (SITUATIONS_PRO as readonly string[]).includes(init.situation_pro ?? '') ? init.situation_pro! : '',
    style_vie: init.style_vie ?? '',
    premier_rdv: init.premier_rdv ?? '',
    musique: init.musique ?? '',
    lieux_favoris: init.lieux_favoris ?? [],
    origine_pays: init.origine_pays ?? '',
    sejour_pays: init.sejour_pays ?? '',
    sejour_ville: init.sejour_ville ?? '',
    sejour_fin: init.sejour_fin ?? '',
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
  const lieux = f.lieux_favoris ?? [];
  const demainIso = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  const resumeDiaspora = [
    f.origine_pays ? nomPays(f.origine_pays, lang) : null,
    f.sejour_pays ? `✈ ${f.sejour_ville || nomPays(f.sejour_pays, lang)}` : null,
  ].filter(Boolean).join(' · ');

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!pret || envoi) return;
    setEnvoi(true); setErreur(undefined); setOk(false);
    const e2 = await sauverEtape(2, { bio: f.bio, profession: f.profession, taille_cm: f.taille ? Number(f.taille) : undefined, etudes: f.etudes || null, situation_pro: f.situation_pro || null, langues: f.langues }, router.push);
    // Le nombre d'enfants n'a de sens que pour « J'en ai » : sinon il est effacé (null).
    const e3 = e2 ?? await sauverEtape(3, { intention: f.intention, enfants: f.enfants, enfants_nb: f.enfants === 'jai' ? (f.enfants_nb ? Number(f.enfants_nb) : null) : null, tabac: f.tabac, alcool: f.alcool, religion: f.religion, interets: f.interets }, router.push);
    const lieuxPropres = lieux.map((l) => ({ nom: l.nom.trim(), type: l.type.trim() })).filter((l) => l.nom.length > 0);
    const e4 = e3 ?? await sauverEtape(4, {
      style_vie: f.style_vie,
      premier_rdv: f.premier_rdv,
      musique: f.musique,
      lieux_favoris: lieuxPropres,
      origine_pays: certifie ? (f.origine_pays || undefined) : undefined,
      sejour_pays: certifie ? (f.sejour_pays || undefined) : undefined,
      sejour_ville: certifie && f.sejour_pays ? (f.sejour_ville || undefined) : undefined,
      sejour_fin: certifie && f.sejour_pays ? (f.sejour_fin || undefined) : undefined,
    }, router.push);
    let lieuOk = true;
    if (!e4 && lieuChange) {
      if (ville.trim().length < 2) { setEnvoi(false); return setErreur(t('c.actionErr')); }
      const { error } = await supabaseBrowser().from('profiles').update({ pays, ville: ville.trim() }).eq('id', userId);
      lieuOk = !error;
    }
    const styleOk = !e4 ? await styleRef.current?.sauver() : true;
    setEnvoi(false);
    if (e4) return setErreur(e4);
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
          <div className="voc-dans-pres">
            <EditeurVocalProfil
              initialUrl={init.vocal_url}
              initialMs={init.vocal_ms}
              initialQuestion={init.vocal_question}
            />
          </div>
          <div>
            <label className="lib" htmlFor="bio">{t('ed.bio')}</label>
            <textarea id="bio" className="zone" maxLength={300} value={f.bio} onChange={(e) => set('bio')(e.target.value)} placeholder={t('ed.bioPh')} />
            <span className="small ed-compte">{f.bio.length} / 300</span>
          </div>
          <div className="rang">
            <div><label className="lib" htmlFor="metier">{t('ed.job')}</label><ChampMetier id="metier" className="zone" value={f.profession} onChange={set('profession')} /></div>
            <div><label className="lib" htmlFor="taille">{t('ed.height')}</label><input id="taille" className="zone" type="number" inputMode="numeric" min={120} max={230} value={f.taille} onChange={(e) => set('taille')(e.target.value)} /></div>
          </div>
          <div className="rang">
            <div><label className="lib" htmlFor="etudes">{t('ed.studies')}</label>
              <select id="etudes" className="zone" value={f.etudes} onChange={(e) => set('etudes')(e.target.value)}><option value="">{t('ed.unset')}</option>{ETUDES.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}</select></div>
            <div><label className="lib" htmlFor="situation_pro">{t('ed.workStatus')}</label>
              <select id="situation_pro" className="zone" value={f.situation_pro ?? ''} onChange={(e) => set('situation_pro')(e.target.value)}><option value="">{t('ed.unset')}</option>{SITUATIONS_PRO.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}</select></div>
          </div>
          <div><span className="lib">{t('ed.langs')}</span><div className="ed-chips"><Chips options={LANGUES} value={f.langues} onChange={set('langues')} /></div></div>
        </details>

        <ModifierLieu pays={pays} ville={ville} onPays={(v) => { setOk(false); setPays(v); }} onVille={(v) => { setOk(false); setVille(v); }} />

        {certifie ? (
        <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('dia.title')}</span><span className="ed-sum-v">{resumeDiaspora || t('ed.unset')}</span></summary>
          <p className="small">{t('dia.sub')}</p>
          <div>
            <label className="lib" htmlFor="origine_pays">{t('dia.origin')}</label>
            <select id="origine_pays" className="zone" value={f.origine_pays ?? ''} onChange={(e) => set('origine_pays')(e.target.value)}>
              <option value="">{t('dia.none')}</option>
              <optgroup label="★">{paysPrio.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}</optgroup>
              <optgroup label="A–Z">{paysReste.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}</optgroup>
            </select>
          </div>
          <div>
            <label className="lib" htmlFor="sejour_pays">{t('dia.tripCountry')} <span className="small">· {t('c.optional')}</span></label>
            <select id="sejour_pays" className="zone" value={f.sejour_pays ?? ''} onChange={(e) => set('sejour_pays')(e.target.value)}>
              <option value="">{t('dia.none')}</option>
              <optgroup label="★">{paysPrio.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}</optgroup>
              <optgroup label="A–Z">{paysReste.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}</optgroup>
            </select>
          </div>
          {f.sejour_pays && (
            <div className="rang">
              <div>
                <label className="lib" htmlFor="sejour_ville">{t('dia.tripCity')}</label>
                <input
                  id="sejour_ville"
                  className="zone"
                  maxLength={60}
                  value={f.sejour_ville ?? ''}
                  onChange={(e) => set('sejour_ville')(e.target.value)}
                  placeholder={t('dia.tripCityPh')}
                />
              </div>
              <div>
                <label className="lib" htmlFor="sejour_fin">{t('dia.tripUntil')}</label>
                <input
                  id="sejour_fin"
                  className="zone"
                  type="date"
                  min={demainIso}
                  value={f.sejour_fin ?? ''}
                  onChange={(e) => set('sejour_fin')(e.target.value)}
                />
              </div>
            </div>
          )}
        </details>
        ) : (
          <div className="dia-lock" role="note">
            <b style={{ display: 'flex', alignItems: 'center', gap: 6 }}><LockIcon size={16} /> {t('dia.title')}</b>
            <p className="small">{t('dia.locked')}</p>
            <Link className="cta" href="/verification/document">{t('dia.lockedCta')}</Link>
          </div>
        )}

        <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('ed.secLooking')}</span><span className="ed-sum-v">{f.intention ? t.v(f.intention) : t('ed.unset')}</span></summary>
          <div><span className="lib">{t('ed.looking')}</span><div className="ed-chips"><Chips options={INTENTIONS} value={f.intention || undefined} onChange={set('intention')} /></div></div>
          <div><span className="lib">{t('ed.kids')}</span><div className="ed-chips"><Chips options={ENFANTS} value={f.enfants || undefined} onChange={set('enfants')} /></div></div>
          {f.enfants === 'jai' && (
            <div><span className="lib">{t('ed.kidsNb')}</span><div className="ed-chips"><Chips options={ENFANTS_NB} value={f.enfants_nb || undefined} onChange={set('enfants_nb')} /></div></div>
          )}
          <div>
            <label className="lib" htmlFor="premier_rdv">{t('ed.firstDate')} <span className="small">· {t('c.optional')}</span></label>
            <select id="premier_rdv" className="zone" value={f.premier_rdv ?? ''} onChange={(e) => set('premier_rdv')(e.target.value)}>
              <option value="">{t('ed.unset')}</option>
              {PREMIERS_RDV.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}
            </select>
          </div>
        </details>

        <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('ed.secLife')}</span><span className="ed-sum-v">{[f.style_vie ? t.v(f.style_vie) : null, `${t.v(f.tabac)} · ${t.v(f.alcool)}`].filter(Boolean).join(' · ')}</span></summary>
          <div>
            <label className="lib" htmlFor="style_vie">{t('ed.lifestyle')} <span className="small">· {t('c.optional')}</span></label>
            <select id="style_vie" className="zone" value={f.style_vie ?? ''} onChange={(e) => set('style_vie')(e.target.value)}>
              <option value="">{t('ed.unset')}</option>
              {STYLES_VIE.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}
            </select>
          </div>
          <div>
            <label className="lib" htmlFor="musique">{t('ed.music')} <span className="small">· {t('c.optional')}</span></label>
            <input id="musique" className="zone" maxLength={80} value={f.musique ?? ''} onChange={(e) => set('musique')(e.target.value)} placeholder={t('ed.musicPh')} />
          </div>
          <div className="rang">
            <div><label className="lib" htmlFor="tabac">{t('ed.tobacco')}</label><select id="tabac" className="zone" value={f.tabac} onChange={(e) => set('tabac')(e.target.value)}>{FREQ.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}</select></div>
            <div><label className="lib" htmlFor="alcool">{t('ed.alcohol')}</label><select id="alcool" className="zone" value={f.alcool} onChange={(e) => set('alcool')(e.target.value)}>{FREQ.map((x) => <option key={x} value={x}>{t.v(x)}</option>)}</select></div>
          </div>
          <div><span className="lib">{t('ed.religion')} <span className="small">· {t('c.optional')}</span></span><div className="ed-chips"><Chips options={RELIGIONS} value={f.religion} onChange={set('religion')} /></div></div>
        </details>

        <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('ed.secInterests')}</span><span className="ed-sum-v">{`${f.interets.length} / 5`}</span></summary>
          <div className="ed-chips"><Chips options={INTERETS} value={f.interets} onChange={set('interets')} max={5} /></div>
        </details>

        <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('ed.favPlaces')}</span><span className="ed-sum-v">{lieux.length ? lieux.map((l) => l.nom).filter(Boolean).join(', ') || `${lieux.length} / 4` : t('ed.unset')}</span></summary>
          <p className="small">{t('ed.favPlacesP')}</p>
          {lieux.map((l, idx) => (
            <div key={idx} className="qa">
              <div className="rang">
                <div>
                  <input
                    className="zone"
                    maxLength={50}
                    value={l.nom}
                    placeholder={t('ed.placeNamePh')}
                    aria-label={t('ed.favPlaces')}
                    onChange={(e) => set('lieux_favoris')(lieux.map((x, n) => (n === idx ? { ...x, nom: e.target.value } : x)))}
                  />
                </div>
                <div>
                  <select
                    className="zone"
                    value={l.type}
                    aria-label={t('ed.favPlaces')}
                    onChange={(e) => set('lieux_favoris')(lieux.map((x, n) => (n === idx ? { ...x, type: e.target.value } : x)))}
                  >
                    {TYPES_LIEU.map((tp) => <option key={tp} value={tp}>{t.v(tp)}</option>)}
                  </select>
                </div>
              </div>
              <div className="row"><span className="sp" /><button type="button" className="lien-doux" onClick={() => set('lieux_favoris')(lieux.filter((_, n) => n !== idx))}>{t('sty.remove')}</button></div>
            </div>
          ))}
          {lieux.length < 4 && (
            <button type="button" className="cta ghost" style={{ height: 46, fontSize: 15 }} onClick={() => set('lieux_favoris')([...lieux, { nom: '', type: TYPES_LIEU[0] }])}>
              {t('ed.addPlace')}
            </button>
          )}
        </details>

        {erreur && <div className="erreur" role="alert">{erreur}</div>}
        {ok && <div className="ok-msg" role="status">{t('ed.saved')}</div>}
        <StyleProfil ref={styleRef} theme={theme} prompts={prompts} premium={premium} />
        <div className="ed-barre"><button className="cta" type="submit" disabled={!pret || envoi}>{envoi ? t('c.saving') : t('c.save')}</button></div>
      </form>
    </div>
  );
}
