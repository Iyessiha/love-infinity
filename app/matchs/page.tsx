import { Logo } from '@/components/Logo';
import Link from 'next/link';
import { MemberNav } from '@/components/MemberNav';
import { Tutoriel } from '@/components/Tutoriel';
import { ChevronRight, MsgIcon, ShieldIcon } from '@/components/Icons';
import { requireActif } from '@/lib/auth';
import { InviteNotifs } from '@/components/InviteNotifs';
import { urlsPhotos } from '@/lib/photos';
import { getT } from '@/lib/lang';
import type { T } from '@/lib/dict';
import { ListeConvs } from '@/components/ListeConvs';
import { ClocheNotifs } from '@/components/ClocheNotifs';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

type Match = {
  match_id: string;
  autre_id: string;
  prenom: string;
  photo_path: string | null;
  cree_le: string;
  dernier_message: string | null;
  dernier_le: string | null;
  non_lus: number;
  dernier_moi: boolean;
  dernier_supprime: boolean;
};

function quand(iso: string, t: T) {
  const d = new Date(iso);
  const jours = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (jours < 1) return t.time(d);
  if (jours < 7) return t.date(d, { weekday: 'short' });
  return t.date(d, { day: 'numeric', month: 'short' });
}

export default async function Matchs() {
  const { supabase } = await requireActif();
  const t = await getT();
  const { data } = await supabase.rpc('mes_matchs');
  const liste = (data ?? []) as Match[];
  const urls = await urlsPhotos(supabase, liste.map((m) => m.photo_path));
  const img = (m: Match) => (m.photo_path ? urls.get(m.photo_path) : undefined);
  const nouveaux = liste.filter((m) => !m.dernier_message);
  const convs = liste.filter((m) => m.dernier_message);
  const nbNonLus = convs.reduce((s, m) => s + (m.non_lus > 0 ? m.non_lus : 0), 0);

  const carteOfficielle = (
    <Link href="/faq" className="conv officiel">
      <div className="av"><Logo width={28} blanc /></div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <b>loveinfinity <span className="coche" aria-label={t('off.verified')}><ShieldIcon size={12} /></span></b>
        <p className="dern">{t('off.sub')}</p>
      </div>
      <ChevronRight size={18} />
    </Link>
  );

  return (
    <>
      <main className="mb">
        <header className="mb-top">
          <Logo width={34} />
          <h1>{t('msgs.title')}</h1>
          <span className="sp" />
          <ClocheNotifs />
          {nbNonLus > 0 ? (
            <span className="sec-compteur alerte">{nbNonLus}</span>
          ) : liste.length > 0 ? (
            <span className="sec-compteur">{liste.length}</span>
          ) : null}
        </header>
        {liste.length > 0 && <p className="sec-intro">{t('msgs.sub')}</p>}

        {liste.length === 0 ? (
          <>
            {carteOfficielle}
            <div className="vide vide-carte">
              <div className="rond-deco"><MsgIcon size={36} /></div>
              <h2>{t('msgs.emptyT')}</h2>
              <p>{t('msgs.emptyP')}</p>
              <Link className="cta" style={{ maxWidth: 300 }} href="/decouvrir">{t('msgs.discover')}</Link>
              <small className="vide-ou">{t('c.or')}</small>
              <Link className="cta ghost" style={{ maxWidth: 300 }} href="/moi/modifier">{t('likes.improve')}</Link>
            </div>
          </>
        ) : (
          <>
            <ListeConvs
              nouveaux={nouveaux.map((m) => ({
                id: m.match_id,
                autreId: m.autre_id,
                prenom: m.prenom,
                photo: img(m),
              }))}
              items={convs.map((m) => ({
                id: m.match_id,
                autreId: m.autre_id,
                prenom: m.prenom,
                photo: img(m),
                dernier: m.dernier_message ?? '',
                quand: m.dernier_le ? quand(m.dernier_le, t) : '',
                nonLus: m.non_lus,
                moi: m.dernier_moi,
                supprime: m.dernier_supprime,
              }))}
            />
            {carteOfficielle}
          </>
        )}
      </main>
      <InviteNotifs />
      <Tutoriel />
      <MemberNav actif="matchs" />
    </>
  );
}
