import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

const SEUIL_RETRAIT = 2500;

export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: 'Non connecté.' }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    pays?: string;
    plateforme?: string;
    reseau_social?: string;
    audience?: string;
    moyen_paiement?: string;
    telephone_momo?: string;
    motivation?: string;
  };

  const db = supabaseAdmin();

  if (body.action === 'demander') {
    const pays = (body.pays ?? 'CI').trim().toUpperCase().slice(0, 2);
    const plateforme = (body.plateforme ?? '').trim().slice(0, 40);
    const reseau = (body.reseau_social ?? '').trim().slice(0, 120);
    const audience = (body.audience ?? '').trim().slice(0, 40);
    const moyen = (body.moyen_paiement ?? 'mobile_money').trim().slice(0, 40);
    const tel = (body.telephone_momo ?? '').trim().slice(0, 80);
    const motivation = (body.motivation ?? '').trim().slice(0, 200);
    if (!plateforme || !reseau || !tel) {
      return NextResponse.json({ ok: false, message: 'Complète la plateforme, ton @pseudo/lien et ton compte de paiement.' }, { status: 400 });
    }
    const { error } = await db.from('ambassadeurs').upsert(
      {
        user_id: user.id,
        statut: 'en_attente',
        pays,
        plateforme,
        reseau_social: `${plateforme} · ${reseau}`,
        audience,
        moyen_paiement: moyen,
        telephone_momo: `${moyen} : ${tel}`,
        motivation,
      },
      { onConflict: 'user_id' },
    );
    if (error) return NextResponse.json({ ok: false, message: 'Impossible d’enregistrer la demande.' }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'retirer') {
    const { data: amb } = await db.from('ambassadeurs').select('statut,telephone_momo').eq('user_id', user.id).maybeSingle();
    if (!amb || amb.statut !== 'actif') {
      return NextResponse.json({ ok: false, message: 'Compte ambassadeur non actif.' }, { status: 403 });
    }
    const [{ data: gains }, { data: retraits }] = await Promise.all([
      db.from('ambassadeur_gains').select('montant_xof').eq('ambassadeur_id', user.id),
      db.from('ambassadeur_retraits').select('montant_xof,statut').eq('ambassadeur_id', user.id).in('statut', ['en_attente', 'paye']),
    ]);
    const total = (gains ?? []).reduce((s, g) => s + g.montant_xof, 0);
    const deja = (retraits ?? []).reduce((s, r) => s + r.montant_xof, 0);
    const dispo = total - deja;
    if (dispo < SEUIL_RETRAIT) {
      return NextResponse.json({ ok: false, message: `Minimum ${SEUIL_RETRAIT} FCFA requis pour un retrait.` }, { status: 400 });
    }
    const tel = (body.telephone_momo ?? amb.telephone_momo ?? '').trim().slice(0, 30);
    if (!tel) return NextResponse.json({ ok: false, message: 'Numéro Mobile Money manquant.' }, { status: 400 });
    const { error } = await db.from('ambassadeur_retraits').insert({
      ambassadeur_id: user.id,
      montant_xof: dispo,
      telephone_momo: tel,
      statut: 'en_attente',
    });
    if (error) return NextResponse.json({ ok: false, message: 'Erreur lors de la demande de retrait.' }, { status: 500 });
    return NextResponse.json({ ok: true, montant: dispo });
  }

  return NextResponse.json({ ok: false, message: 'Action inconnue.' }, { status: 400 });
}
