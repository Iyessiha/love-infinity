import { signatureValide } from '@/lib/reactivation';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const page = (corps: string, status = 200) => new Response(
  `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>loveinfinity</title></head><body style="margin:0;background:#FBF6EE;color:#2B1B22;font:17px/1.6 Arial,Helvetica,sans-serif"><main style="max-width:460px;margin:12vh auto;padding:0 24px;text-align:center"><h1 style="font:700 26px Georgia,serif;color:#4A0E2E">loveinfinity</h1>${corps}</main></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } },
);
function membre(req: Request): string | null {
  const q = new URL(req.url).searchParams; const u = q.get('u') ?? '';
  return /^[0-9a-f-]{36}$/.test(u) && signatureValide(u, q.get('s') ?? '') ? u : null;
}
const INVALIDE = '<p>Ce lien n’est pas valide. / This link is not valid.</p>';

/** La page demande une confirmation : les antivirus de messagerie ouvrent les liens tout seuls. */
export async function GET(req: Request) {
  if (!membre(req)) return page(INVALIDE, 400);
  return page('<p>Ne plus recevoir les emails de relance ?<br><small>Stop receiving reminder emails?</small></p><form method="post"><button style="border:0;border-radius:999px;padding:14px 30px;background:#4A0E2E;color:#fff;font:bold 16px Arial;cursor:pointer">Me désinscrire / Unsubscribe</button></form>');
}

/** Confirmation, ou désinscription en un clic de la messagerie (List-Unsubscribe-Post). */
export async function POST(req: Request) {
  const u = membre(req); if (!u) return page(INVALIDE, 400);
  const { error } = await supabaseAdmin().from('notif_prefs').upsert({ user_id: u, emails_relance: false, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  return error ? page('<p>Réessaie dans un instant. / Please try again.</p>', 500) : page('<p>C’est fait : tu ne recevras plus ces emails.<br><small>Done: you will no longer receive these emails.</small></p>');
}
