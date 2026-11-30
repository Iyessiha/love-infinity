import Link from 'next/link';
import { notFound } from 'next/navigation';
import { dateHeure, MOTIFS_SIGNALEMENT, requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';
type M = { id: string; sender_id: string; body: string; created_at: string; deleted_at: string | null; media_path: string | null; media_type: string | null };

export default async function ConversationSignalee({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const { data: r } = await supabase.from('reports').select('id,reporter_id,reported_id,reason,details,created_at,status').eq('id', id).maybeSingle();
  if (!r) notFound();
  const [{ data }, { data: profils }] = await Promise.all([
    supabase.rpc('admin_conversation', { p_report: id }),
    supabase.from('profiles').select('id,prenom').in('id', [r.reporter_id, r.reported_id]),
  ]);
  const msgs = ((data ?? []) as M[]).slice().reverse();
  const nom = new Map((profils ?? []).map((p) => [p.id, p.prenom ?? 'Membre']));
  const chemins = msgs.filter((m) => m.media_path).map((m) => m.media_path as string);
  const signees = chemins.length ? (await supabase.storage.from('chat').createSignedUrls(chemins, 600)).data ?? [] : [];
  const url = (p: string | null) => signees.find((s) => s.path === p)?.signedUrl ?? undefined;

  return (
    <>
      <Link href="/admin/signalements" className="muted">← Signalements</Link>
      <header>
        <h1>Conversation signalée</h1>
        <p className="lede">{MOTIFS_SIGNALEMENT[r.reason] ?? r.reason} · signalé par <b>{nom.get(r.reporter_id)}</b> contre <b>{nom.get(r.reported_id)}</b> le {dateHeure(r.created_at)}. Seuls les 100 derniers messages de ces deux membres sont montrés. Les messages supprimés restent visibles ici.</p>
      </header>
      {r.details && <blockquote style={{ margin: 0, padding: '10px 14px', background: '#FBF6EE', borderLeft: '3px solid #E8873A', borderRadius: 8 }}>{r.details}</blockquote>}
      <section className="adm-card" aria-label="Messages">
        {msgs.length === 0 && <p className="adm-empty">Aucun message échangé.</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {msgs.map((m) => {
            const signale = m.sender_id === r.reported_id;
            return (
              <div key={m.id} style={{ alignSelf: signale ? 'flex-start' : 'flex-end', maxWidth: '82%', background: signale ? '#FDECEA' : '#F3ECE6', borderRadius: 14, padding: '8px 12px' }}>
                <div className="muted" style={{ fontSize: 12 }}>{nom.get(m.sender_id)} · {dateHeure(m.created_at)}{m.deleted_at ? ' · supprimé par son auteur' : ''}</div>
                {m.media_type === 'image' && url(m.media_path) && /* eslint-disable-next-line @next/next/no-img-element */ <img src={url(m.media_path)} alt="Photo envoyée" style={{ maxWidth: 240, borderRadius: 10, marginTop: 4 }} />}
                {m.media_type === 'audio' && url(m.media_path) && <audio controls src={url(m.media_path)} style={{ marginTop: 4, maxWidth: '100%' }} />}
                {!m.media_type && <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.body}</div>}
              </div>
            );
          })}
        </div>
      </section>
      <Link className="adm-btn ghost" href={`/admin/membres/${r.reported_id}`}>Fiche du membre signalé</Link>
    </>
  );
}
