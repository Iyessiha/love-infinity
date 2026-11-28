import Link from 'next/link';
import { StyleProfil } from '@/components/StyleProfil';
import { MemberNav } from '@/components/MemberNav';
import { ChevronLeft } from '@/components/Icons';
import { urlsPhotos } from '@/lib/photos';
import { themeFond } from '@/lib/themes';
import { requireComplet } from '@/lib/auth';
import { getT } from '@/lib/lang';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

export default async function MonStyle() {
  const { supabase, user } = await requireComplet();
  const t = await getT();
  const [{ data: p }, { data: abo }, { data: photos }] = await Promise.all([
    supabase.from('profiles').select('theme,prompts,prenom,birth_date,ville').eq('id', user.id).single(),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
    supabase.from('profile_photos').select('path').eq('user_id', user.id).order('position').limit(1),
  ]);
  const urls = await urlsPhotos(supabase, (photos ?? []).map((x) => x.path));
  const age = p?.birth_date ? Math.floor((Date.now() - new Date(p.birth_date).getTime()) / 31557600000) : null;
  const premium = Boolean(abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date());
  return (
    <>
      <main className={`mb${themeFond(p?.theme, premium) ? ' moi-themed' : ''}`} data-theme={themeFond(p?.theme, premium)}>
        <header className="mb-top"><Link className="mb-ico" href="/moi" aria-label={t('c.back')}><ChevronLeft /></Link><h1 style={{ fontSize: 24 }}>{t('me.styleT')}</h1></header>
        <StyleProfil theme={p?.theme ?? 'classique'} prompts={(p?.prompts as { q: string; a: string }[]) ?? []} premium={premium} apercu={{ photo: photos?.[0]?.path ? urls.get(photos[0].path) ?? null : null, prenom: p?.prenom ?? '', age, ville: p?.ville ?? null }} />
      </main>
      <MemberNav actif="moi" />
    </>
  );
}
