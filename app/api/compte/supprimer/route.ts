import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/**
 * Suppression définitive du compte de l'utilisateur connecté : fichiers du stockage puis compte (le reste part en
 * cascade). Avant de supprimer, ce qui restait sur le portefeuille (crédits, gains, retrait en cours) est inscrit dans
 * `comptes_supprimes` avec le numéro et l'email : le membre peut être remboursé sur demande (jamais de confiscation).
 */
export async function POST() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const admin = supabaseAdmin();
  try {
    for (const bucket of ['photos', 'verifications', 'clips']) {
      for (const dossier of [user.id, `${user.id}/stories`, `${user.id}/fil`]) {
        const { data } = await admin.storage.from(bucket).list(dossier, { limit: 1000 });
        const chemins = (data ?? []).filter((f) => f.id).map((f) => `${dossier}/${f.name}`);
        if (chemins.length) await admin.storage.from(bucket).remove(chemins);
      }
    }
    const { data: ms } = await admin.from('matches').select('id').or(`user_a.eq.${user.id},user_b.eq.${user.id}`);
    for (const m of ms ?? []) {
      const dossier = `${m.id}/${user.id}`;
      const { data } = await admin.storage.from('chat').list(dossier, { limit: 1000 });
      const chemins = (data ?? []).filter((f) => f.id).map((f) => `${dossier}/${f.name}`);
      if (chemins.length) await admin.storage.from('chat').remove(chemins);
    }
    // Solde éventuel : trace avant la cascade (le portefeuille et ses mouvements disparaissent avec le compte).
    const { data: pw } = await admin.from('portefeuilles').select('solde_xof,gains_xof,en_attente_retrait_xof').eq('user_id', user.id).maybeSingle();
    if (pw && (pw.solde_xof > 0 || pw.gains_xof > 0 || pw.en_attente_retrait_xof > 0)) {
      const { data: pr } = await admin.from('profiles').select('phone_e164,email').eq('id', user.id).maybeSingle();
      await admin.from('comptes_supprimes').upsert({
        user_id: user.id, telephone: pr?.phone_e164 ?? null, email: pr?.email ?? user.email ?? null,
        solde_xof: pw.solde_xof, gains_xof: pw.gains_xof, en_attente_xof: pw.en_attente_retrait_xof,
      });
    }
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;
    await supabase.auth.signOut();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
