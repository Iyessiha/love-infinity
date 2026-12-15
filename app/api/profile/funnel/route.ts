import { NextResponse } from 'next/server';
import { SchemaReponsesFunnel } from '@/lib/funnelServeur';
import { appliquerReponsesFunnel } from '@/lib/funnelServeur';
import { supabaseServer } from '@/lib/supabase/server';
import { after } from 'next/server';
import { emailBienvenueUneFois } from '@/lib/email';

export const dynamic = 'force-dynamic';

/**
 * Reporte dans le profil les réponses données pendant l'inscription, après confirmation du compte.
 *  • Avec un corps : réponses du brouillon conservé dans le navigateur (cas habituel).
 *  • Sans : celles enregistrées avec le compte à la création (lien de confirmation ouvert dans un autre
 *    navigateur ou sur un autre appareil). Une fois reportées, elles sont retirées du compte.
 */
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, code: 'auth' }, { status: 401 });
  // Compte confirmé par code (sans passer par le lien) : la bienvenue part d'ici, une seule fois par compte.
  after(() => emailBienvenueUneFois(user));

  const brut = await req.json().catch(() => null);
  const corps = SchemaReponsesFunnel.safeParse(brut ?? {});
  if (!corps.success) return NextResponse.json({ ok: false, code: 'invalide' }, { status: 400 });
  const duCompte = SchemaReponsesFunnel.safeParse(user.user_metadata?.funnel ?? {});
  const locales = Object.keys(corps.data).length > 0;
  const reponses = locales ? corps.data : duCompte.success ? duCompte.data : {};
  if (Object.keys(reponses).length === 0) return NextResponse.json({ ok: true, champs: [], signature: false });

  const r = await appliquerReponsesFunnel(supabase, user.id, reponses);
  if ('erreur' in r) return NextResponse.json({ ok: false, code: 'erreur' }, { status: 400 });

  if (!locales && duCompte.success) {
    // Les réponses sont dans le profil : on ne les garde plus sur le compte (un champ vidé plus tard ne doit pas revenir).
    void supabase.auth.updateUser({ data: { funnel: null } }).then(() => undefined, () => undefined);
  }
  return NextResponse.json({ ok: true, ...r });
}
