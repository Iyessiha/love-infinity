import { getT } from '@/lib/lang';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { hmac } from '@/lib/hash';
import { passwordOk } from '@/lib/password';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(72),
  acceptCgu: z.literal(true),
  website: z.string().optional(), // piège à robots : doit rester vide
  startedAt: z.number(), // heure d'ouverture du formulaire (ms)
  captchaToken: z.string().optional(),
  // Réponses du tunnel d'inscription : bornées, rangées dans les métadonnées de l'utilisateur (aucune donnée sensible).
  intake: z
    .object({
      intention: z.enum(['serieuse', 'mariage', 'amitie', 'decouverte']).optional(),
      valeurs: z.array(z.string().max(24)).max(3).optional(),
      pays: z.string().max(60).optional(),
      ville: z.string().max(60).optional(),
      ageMin: z.number().int().min(18).max(99).optional(),
      ageMax: z.number().int().min(18).max(99).optional(),
      rire: z.string().max(60).optional(),
    })
    .optional(),
});

const MAX_PAR_HEURE = 5;
const DELAI_MINI_MS = 3000;

const reponse = (status: number, code: string, message: string) =>
  NextResponse.json({ ok: false, code, message }, { status });

export async function POST(req: Request) {
  const t = await getT();
  const ip = (req.headers.get('x-forwarded-for') ?? 'inconnu').split(',')[0].trim();
  const ipHash = hmac(ip);
  const admin = supabaseAdmin();
  const noter = (outcome: string, email?: string) =>
    admin.from('signup_attempts').insert({ ip_hash: ipHash, email_canonical: email ?? null, outcome });

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return reponse(400, 'requete', t('err.badreq'));
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return reponse(400, 'champs', t('err.signupFields'));
  const { email, password, website, startedAt, captchaToken, intake } = parsed.data;

  // 1. Robots : champ piège rempli, ou formulaire envoyé trop vite
  if (website) {
    await noter('honeypot');
    return reponse(400, 'requete', t('err.badreq'));
  }
  if (Date.now() - startedAt < DELAI_MINI_MS) {
    await noter('trop_rapide');
    return reponse(429, 'trop_rapide', t('err.fast'));
  }

  // 2. Limite par adresse IP : 5 essais par heure
  const depuis = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin
    .from('signup_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gte('created_at', depuis);
  if ((count ?? 0) >= MAX_PAR_HEURE) {
    return reponse(429, 'limite', t('err.tooMany'));
  }

  // 3. Mot de passe
  if (!passwordOk(password)) {
    return reponse(400, 'mot_de_passe', t('err.pwd'));
  }

  // 4. Création du compte. Le CAPTCHA est vérifié par Supabase (réglage Authentication > Attack Protection).
  const supabase = await supabaseServer();
  // Lien de confirmation : l'URL du site si elle est configurée, sinon l'origine de la requête (jamais localhost
  // en production : une URL hors liste autorisée serait ignorée par Supabase, qui renverrait vers la page d'accueil).
  const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, '');
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${site}/auth/callback`, captchaToken, data: { intake: intake ?? null } },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    await noter('refuse');
    if (msg.includes('email_jetable') || msg.includes('database error')) {
      // Domaine jetable ou email déjà utilisé (même canonique) : message volontairement général
      return reponse(400, 'email', t('err.email'));
    }
    if (msg.includes('captcha')) return reponse(400, 'captcha', t('err.captcha'));
    return reponse(400, 'inscription', t('err.signup'));
  }

  await noter('ok');
  return NextResponse.json({ ok: true });
}
