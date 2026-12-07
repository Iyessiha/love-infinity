import { notFound } from 'next/navigation';
import { Chat, type Msg } from '@/components/Chat';
import { themeFond } from '@/lib/themes';
import { requireComplet } from '@/lib/auth';
import { chargerCartesProfils } from '@/lib/enrichir';
import { getT } from '@/lib/lang';
import { I18nProvider } from '@/components/I18n';

export const dynamic = 'force-dynamic';

const MSG_COLS = 'id,sender_id,body,created_at,read_at,reply_to,deleted_at,edited_at,media_path,media_type,media_ms,cadeau_id';

export default async function Conversation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, user } = await requireComplet();
  const t = await getT();

  const [{ data: pr }, { data: abo }, { data: matchs }, { data: msgs }] = await Promise.all([
    supabase.from('profiles').select('theme,interets,langues,verification_level').eq('id', user.id).maybeSingle(),
    supabase.from('subscriptions').select('plan,expires_at').eq('user_id', user.id).maybeSingle(),
    supabase.rpc('mes_matchs'),
    supabase.from('messages').select(MSG_COLS).eq('match_id', id).order('created_at', { ascending: true }).limit(200),
  ]);
  const premium = Boolean(abo && abo.plan === 'premium' && new Date(abo.expires_at) > new Date());
  const themeF = themeFond(pr?.theme, premium);

  const m = (matchs ?? []).find((x: { match_id: string }) => x.match_id === id) as
    | { autre_id: string; prenom: string; photo_path: string | null; cree_le: string }
    | undefined;
  if (!m) notFound();

  const cartesMap = await chargerCartesProfils(
    [{ id: m.autre_id, prenom: m.prenom, photo_path: m.photo_path }],
    supabase,
  );
  const profilAutre = cartesMap.get(m.autre_id);
  const photo = profilAutre?.photos?.[0] ?? null;

  return (
    <I18nProvider lang={t.lang}>
      <main className={`mb chatpage${themeF ? ' chat-themed' : ''}`} data-theme={themeF}>
        <Chat
          matchId={id}
          moi={user.id}
          prenom={m.prenom}
          autreId={m.autre_id}
          initial={(msgs ?? []) as Msg[]}
          photo={photo}
          depuis={t.date(m.cree_le)}
          premium={premium}
          traduction={Boolean(process.env.DEEPL_API_KEY || process.env.ANTHROPIC_API_KEY)}
          certifie={(pr?.verification_level ?? 0) >= 3}
          profilAutre={profilAutre}
          commun={{
            interets: (pr?.interets as string[] | null) ?? [],
            langues: (pr?.langues as string[] | null) ?? [],
          }}
        />
      </main>
    </I18nProvider>
  );
}
