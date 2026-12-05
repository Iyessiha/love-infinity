'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { Check, EyeIcon, FlowerIcon, GiftIcon, MsgIcon, TrashIcon } from '@/components/Icons';
import { iconeCadeau, imageCadeau } from '@/lib/cadeaux';
import { useMontant } from '@/components/Devise';

export type Publication = {
  id: string;
  kind: 'photo' | 'video' | 'texte';
  path?: string | null;
  url?: string;
  texte?: string | null;
  fond?: number | null;
  legende?: string | null;
  destination: 'story' | 'fil';
  creeLe: string;
  expireLe: string;
  /** Vues : compteur pour tous ; prénoms seulement pour les abonnés (même règle que les stories). */
  vues: number;
  vuesNoms: { id: string; prenom: string }[];
  fleurs: number;
  commentaires: number;
  cadeaux: { id: string; nom: string; icone: string; de: string; xof: number }[];
};

/** « Expire mer. 18:40 · dans 5 h » : la date suffit pour une story, le relatif pour un post du Fil. */
function expiration(p: Publication, t: ReturnType<typeof useT>) {
  const reste = new Date(p.expireLe).getTime() - Date.now();
  const h = Math.max(0, Math.round(reste / 3600000));
  const relatif = h >= 48 ? t('pub.left.d', { n: Math.round(h / 24) }) : t('pub.left.h', { n: h });
  return `${t('pub.expires', { x: t.date(p.expireLe, { weekday: 'short', hour: '2-digit', minute: '2-digit' }) })} · ${relatif}`;
}

/** Mes publications actives (stories 24 h et posts du Fil 7 j) : vues, fleurs, commentaires, cadeaux reçus, suppression. */
export function MesPublications({ items }: { items: Publication[] }) {
  const t = useT();
  const montant = useMontant();
  const router = useRouter();
  const [liste, setListe] = useState(items);
  useEffect(() => setListe(items), [items]);
  const [filtre, setFiltre] = useState<'tout' | 'story' | 'fil'>('tout');
  const [suppr, setSuppr] = useState<string | null>(null);
  const [vuesPour, setVuesPour] = useState<string | null>(null);

  const vus = liste.filter((p) => filtre === 'tout' || p.destination === filtre);
  const totaux = liste.reduce(
    (a, p) => ({ vues: a.vues + p.vues, fleurs: a.fleurs + p.fleurs, commentaires: a.commentaires + p.commentaires, cadeaux: a.cadeaux + p.cadeaux.length, xof: a.xof + p.cadeaux.reduce((x, c) => x + c.xof, 0) }),
    { vues: 0, fleurs: 0, commentaires: 0, cadeaux: 0, xof: 0 },
  );

  async function supprimer(p: Publication) {
    if (suppr !== p.id) return setSuppr(p.id);
    const sb = supabaseBrowser();
    const { error } = await sb.from('stories').delete().eq('id', p.id);
    if (error) return setSuppr(null);
    if (p.path) await sb.storage.from(p.kind === 'video' ? 'clips' : 'photos').remove([p.path]).catch(() => undefined);
    setSuppr(null);
    setListe((l) => l.filter((x) => x.id !== p.id));
    router.refresh();
  }

  return (
    <>
      <div className="pub-sommaire" aria-label={t('pub.summary')}>
        <div><b>{liste.length}</b><small>{t('pub.posts')}</small></div>
        <div><b>{totaux.vues}</b><small>{t('pub.views')}</small></div>
        <div><b>{totaux.fleurs}</b><small>{t('pub.flowers')}</small></div>
        <div><b>{totaux.cadeaux}</b><small>{t('pub.gifts')}</small></div>
        <div><b>{montant(totaux.xof)}</b><small>{t('pub.received')}</small></div>
      </div>

      {liste.length > 0 && (
        <div className="moi-tabs-wrap">
          <div className="moi-tabs" role="tablist" aria-label={t('pub.title')}>
            <button type="button" role="tab" aria-selected={filtre === 'tout'} className={`moi-tab${filtre === 'tout' ? ' on' : ''}`} onClick={() => setFiltre('tout')}>{t('pub.all')}</button>
            <button type="button" role="tab" aria-selected={filtre === 'story'} className={`moi-tab${filtre === 'story' ? ' on' : ''}`} onClick={() => setFiltre('story')}>{t('pub.story')}</button>
            <button type="button" role="tab" aria-selected={filtre === 'fil'} className={`moi-tab${filtre === 'fil' ? ' on' : ''}`} onClick={() => setFiltre('fil')}>{t('pub.fil')}</button>
          </div>
        </div>
      )}

      {vus.length === 0 ? (
        <div className="vide vide-carte">
          <p>{liste.length === 0 ? t('pub.empty') : t('pub.emptyFilter')}</p>
          <Link className="cta" style={{ height: 46, fontSize: 15 }} href="/fil">{t('fil.post')}</Link>
        </div>
      ) : (
        <ul className="pub-liste">
          {vus.map((p) => {
            const xof = p.cadeaux.reduce((x, c) => x + c.xof, 0);
            return (
              <li key={p.id} className="pub-carte">
                <div className="pub-vignette">
                  {p.kind === 'texte'
                    ? <div className={`st-fond f${p.fond ?? 0}`}>{p.texte}</div>
                    : p.kind === 'video'
                    ? <video src={p.url} muted playsInline preload="metadata" />
                    : p.url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={p.url} alt="" loading="lazy" />
                    : null}
                </div>
                <div className="pub-corps">
                  <div className="pub-tete">
                    <span className={`pub-badge ${p.destination}`}>{t(`pub.badge.${p.destination}`)}</span>
                    <small>{expiration(p, t)}</small>
                  </div>
                  {p.legende && <p className="pub-legende">{p.legende}</p>}
                  <div className="pub-stats">
                    <button type="button" className={`pub-stat${vuesPour === p.id ? ' on' : ''}`} aria-expanded={vuesPour === p.id} aria-label={t('st.seenBy')} onClick={() => setVuesPour((v) => (v === p.id ? null : p.id))}>
                      <EyeIcon size={15} /> <b>{p.vues}</b><small>{t('pub.views')}</small>
                    </button>
                    <span className="pub-stat fleur"><FlowerIcon filled size={15} /> <b>{p.fleurs}</b><small>{t('pub.flowers')}</small></span>
                    <span className="pub-stat"><MsgIcon size={15} /> <b>{p.commentaires}</b><small>{t('pub.comments')}</small></span>
                    <span className="pub-stat"><GiftIcon size={15} /> <b>{p.cadeaux.length}</b><small>{t('pub.gifts')}</small></span>
                  </div>
                  {p.cadeaux.length > 0 && (
                    <div className="pub-cadeaux" aria-label={t('pub.gifts')}>
                      {p.cadeaux.map((c) => (
                        <span key={c.id} className="pub-cadeau">
                          {imageCadeau(c.icone)
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={imageCadeau(c.icone)} alt="" width={20} height={20} />
                            : <i aria-hidden="true">{iconeCadeau(c.icone)}</i>}
                          {c.nom} · {c.de}
                        </span>
                      ))}
                    </div>
                  )}
                  {xof > 0 && <p className="pub-xof">{t('pub.receivedN', { x: montant(xof) })}</p>}
                  {vuesPour === p.id && (
                    <div className="pub-vues" role="region" aria-label={t('st.seenBy')}>
                      <b>{t('st.seenBy')}</b>
                      {p.vues === 0 && <span>{t('st.noViews')}</span>}
                      {p.vuesNoms.map((n) => <span key={n.id}>{n.prenom}</span>)}
                      {p.vues > 0 && p.vuesNoms.length === 0 && <Link href="/abonnement">{t('st.premiumSee')}</Link>}
                    </div>
                  )}
                  <div className="pub-actions">
                    <Link href={`/fil?p=${p.id}`}>{t('pub.see')}</Link>
                    <button type="button" className={suppr === p.id ? 'on' : ''} onClick={() => void supprimer(p)}>
                      {suppr === p.id ? <Check size={16} /> : <TrashIcon size={16} />} {suppr === p.id ? t('fil.confirmDel') : t('fil.delShort')}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
