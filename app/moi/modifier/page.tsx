import Link from 'next/link';
import { EditerProfil } from '@/components/EditerProfil';
import { MemberNav } from '@/components/MemberNav';
import { ChevronLeft } from '@/components/Icons';
import { requireComplet } from '@/lib/auth';
import { urlsPhotos } from '@/lib/photos';
import { enrichirProfils } from '@/lib/enrichir';
import { getT } from '@/lib/lang';
import type { PhotoItem } from '@/components/GestionPhotos';
import '@/app/membre.css';

export const dynamic = 'force-dynamic';

export default async function Modifier() {
  const { supabase, user } = await requireComplet();
  const t = await getT();
  const [{ data: p }, { data: photos }, { data: abo }, { data: attente }, extras] = await Promise.all([
    supabase.from('profiles').select('ville,pays,bio,profession,taille_cm,etudes,langues,intention,enfants,enfants_nb,tabac,alcool,religion,interets,theme,prompts,verification_level').eq('id', user.id).single(),
    supabase.from('profile_photos').select('path').eq('user_id', user.id).order('position'),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
    supabase.from('photos_en_attente').select('path').eq('user_id', user.id).order('created_at'),
    enrichirProfils([user.id], supabase),
  ]);
  const extra = extras.get(user.id);
  const premium = Boolean(abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date());
  const urls = await urlsPhotos(supabase, [...(photos ?? []), ...(attente ?? [])].map((x) => x.path));
  const liste: PhotoItem[] = [
    ...(photos ?? []).map((x) => ({ path: x.path, url: urls.get(x.path) ?? '', attente: false })),
    ...(attente ?? []).map((x) => ({ path: x.path, url: urls.get(x.path) ?? '', attente: true })),
  ].filter((x) => x.url);

  return (
    <>
      <main className="mb">
        <header className="mb-top"><Link className="mb-ico" href="/moi" aria-label={t('c.back')}><ChevronLeft /></Link><h1 style={{ fontSize: 24 }}>{t('ed.title')}</h1></header>
        <EditerProfil userId={user.id} init={{
          pays: p?.pays ?? 'CI', ville: p?.ville ?? '',
          bio: p?.bio ?? '', profession: p?.profession ?? '', taille: p?.taille_cm ? String(p.taille_cm) : '', etudes: p?.etudes ?? '',
          situation_pro: extra?.situation_pro ?? '',
          langues: p?.langues ?? [], intention: p?.intention ?? '', enfants: p?.enfants ?? '', enfants_nb: p?.enfants_nb ? String(p.enfants_nb) : '', tabac: p?.tabac ?? 'Non', alcool: p?.alcool ?? 'Non',
          religion: p?.religion ?? 'Je préfère ne pas dire', interets: p?.interets ?? [],
          style_vie: extra?.style_vie ?? '', premier_rdv: extra?.premier_rdv ?? '', musique: extra?.musique ?? '',
          lieux_favoris: extra?.lieux_favoris ?? [],
          origine_pays: extra?.origine_pays ?? '',
          sejour_pays: extra?.sejour_pays ?? '',
          sejour_ville: extra?.sejour_ville ?? '',
          sejour_fin: extra?.sejour_fin ?? '',
          vocal_url: extra?.vocal_url ?? null,
          vocal_ms: extra?.vocal_ms ?? null,
          vocal_question: extra?.vocal_question ?? null,
        }} photos={liste} theme={p?.theme ?? 'classique'} prompts={(p?.prompts as { q: string; a: string }[]) ?? []} premium={premium} niveau={p?.verification_level ?? 0} />
      </main>
      <MemberNav actif="moi" />
    </>
  );
}
