import { notFound, redirect } from 'next/navigation';
import { FicheVip } from '@/components/FicheVip';
import type { Carte } from '@/components/Pile';
import { requireComplet } from '@/lib/auth';
import { urlsPhotos } from '@/lib/photos';
import { enrichirProfils } from '@/lib/enrichir';
import { getT } from '@/lib/lang';
import { I18nProvider } from '@/components/I18n';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

type Ligne = Omit<Carte, 'photos' | 'interets' | 'langues'> & { interets: string[] | null; langues: string[] | null; photos: string[] | null; prompts: { q: string; a: string }[] | null };

export default async function FicheVipPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, user } = await requireComplet();
  const t = await getT();
  const { data: abo } = await supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle();
  const premium = Boolean(abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date());
  if (!premium) redirect('/abonnement#choix');

  const [{ data }, { data: moiPhoto }, { data: moiProfil }] = await Promise.all([
    supabase.rpc('fiche_vip', { p_id: id }),
    supabase.from('profile_photos').select('path').eq('user_id', user.id).order('position').limit(1),
    supabase.from('profiles').select('prenom,verification_level,interets,langues').eq('id', user.id).single(),
  ]);
  const p = ((data ?? []) as Ligne[])[0];
  if (!p) redirect('/vip');
  const [urls, extras] = await Promise.all([
    urlsPhotos(supabase, [...(p.photos ?? []), moiPhoto?.[0]?.path]),
    enrichirProfils([p.id], supabase),
  ]);
  const extra = extras.get(p.id);
  const carte: Carte = {
    ...p,
    ...(extra ?? {}),
    interets: p.interets ?? [],
    langues: p.langues ?? [],
    photos: (p.photos ?? []).map((x) => urls.get(x)).filter((x): x is string => !!x),
    premium: Boolean(extra?.premium || (p.theme && p.theme !== 'classique')),
  };

  return (
    <I18nProvider lang={t.lang}>
      <main className="mb">
        <FicheVip c={carte} moi={{ prenom: moiProfil?.prenom ?? '', photo: moiPhoto?.[0]?.path ? urls.get(moiPhoto[0].path) ?? null : null, interets: (moiProfil?.interets as string[] | null) ?? [], langues: (moiProfil?.langues as string[] | null) ?? [] }} peutEcrire={(moiProfil?.verification_level ?? 0) >= 2} />
      </main>
    </I18nProvider>
  );
}
