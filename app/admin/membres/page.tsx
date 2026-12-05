import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { hmac } from '@/lib/hash';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { age, dateCourte, pays, requireAdmin, STATUT_COMPTE, nombre } from '@/lib/admin';
import { GENRE_LABEL, NIVEAU_LABEL } from '@/lib/verification';
import { Avatar, NiveauPoints } from '@/components/admin/Charts';

const MESSAGES: Record<string, string> = {
  active: 'Compte réactivé.',
  suspended: 'Compte suspendu : le membre ne peut plus utiliser l’application.',
  banned: 'Compte banni : son numéro de téléphone est aussi bloqué pour de futures inscriptions.',
  offert: 'Premium offert : les jours ont été ajoutés à l’abonnement du membre.',
  erreur: 'Action impossible. Tu ne peux pas agir sur ton propre compte ni sur un autre administrateur, et un compte sans numéro ne peut pas être réactivé.',
};
const FILTRES = [['', 'Tous'], ['active', 'Actifs'], ['pending', 'En attente'], ['suspended', 'Suspendus'], ['banned', 'Bannis']] as const;

async function offrir(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id'));
  const jours = Number(formData.get('jours'));
  const retour = String(formData.get('retour') || '/admin/membres');
  const base = retour.startsWith('/admin/membres') ? retour.split('?')[0] : '/admin/membres';
  if (![7, 30, 90, 365].includes(jours)) redirect(`${base}?m=erreur`);
  const db = supabaseAdmin();
  const { data: abo } = await db.from('subscriptions').select('expires_at').eq('user_id', id).maybeSingle();
  const debut = Math.max(Date.now(), abo ? new Date(abo.expires_at).getTime() : 0);
  const { error } = await db.from('subscriptions').upsert({ user_id: id, plan: 'premium', expires_at: new Date(debut + jours * 86400000).toISOString() });
  redirect(`${base}?m=${error ? 'erreur' : 'offert'}`);
}

async function changer(formData: FormData) {
  'use server';
  const id = String(formData.get('id'));
  const statut = String(formData.get('statut'));
  const retour = String(formData.get('retour') || '/admin/membres');
  const base = retour.startsWith('/admin/membres') ? retour.split('?')[0] : '/admin/membres';
  const supabase = await supabaseServer();
  const { data: profil } = await supabase.from('profiles').select('phone_e164').eq('id', id).maybeSingle();
  const { error } = await supabase.rpc('changer_statut_membre', { p_id: id, p_statut: statut });
  if (error) redirect(`${base}?m=erreur`);
  // Bannir bloque aussi le numéro (empreinte seulement) ; réactiver le débloque.
  if (profil?.phone_e164) {
    try {
      const h = hmac(profil.phone_e164);
      const admin = supabaseAdmin();
      if (statut === 'banned') await admin.from('blocked_phones').upsert({ phone_hash: h });
      else await admin.from('blocked_phones').delete().eq('phone_hash', h);
    } catch { /* HASH_SECRET absent : le statut est quand même changé */ }
  }
  revalidatePath('/admin', 'layout');
  redirect(`${base}?m=${statut}`);
}

const PAR_PAGE = 50;
const TRI: Record<string, { label: string; ordre: [string, { ascending: boolean }][] }> = {
  recent: { label: 'Plus récents', ordre: [['created_at', { ascending: false }]] },
  ancien: { label: 'Plus anciens', ordre: [['created_at', { ascending: true }]] },
  niveau: { label: 'Les plus vérifiés', ordre: [['verification_level', { ascending: false }], ['created_at', { ascending: false }]] },
};
const STATUTS = [['', 'Tous'], ['active', 'Actifs'], ['pending', 'En attente'], ['suspended', 'Suspendus'], ['banned', 'Bannis']] as const;

export default async function Membres({ searchParams }: { searchParams: Promise<{ m?: string; statut?: string; q?: string; niveau?: string; tri?: string; page?: string }> }) {
  const { m: msg, statut: statutBrut = '', q: qBrut = '', niveau: nBrut = '', tri: triBrut = '', page: pageBrut = '1' } = await searchParams;
  const statut = (['active', 'pending', 'suspended', 'banned'] as readonly string[]).includes(statutBrut) ? statutBrut : '';
  const terme = qBrut.trim().replace(/[%,()*]/g, ' ').slice(0, 40);
  const niveau = ['1', '2', '3'].includes(nBrut) ? Number(nBrut) : 0;
  const tri = TRI[triBrut] ? triBrut : 'recent';
  const page = Math.max(1, Number(pageBrut) || 1);
  const { supabase, user } = await requireAdmin();
  const { data: admins } = await supabase.from('admins').select('user_id');
  const idsAdmins = new Set((admins ?? []).map((a) => a.user_id));

  // Compteurs par statut (pour les puces de filtre), sans lire les lignes.
  const compter = (s?: string) => (s ? supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('account_status', s) : supabase.from('profiles').select('id', { count: 'exact', head: true }));
  const [{ count: total }, { count: nActifs }, { count: nAttente }, { count: nSusp }, { count: nBan }] = await Promise.all([
    compter(), compter('active'), compter('pending'), compter('suspended'), compter('banned'),
  ]);
  const compteurs: Record<string, number> = { '': total ?? 0, active: nActifs ?? 0, pending: nAttente ?? 0, suspended: nSusp ?? 0, banned: nBan ?? 0 };

  let req = supabase
    .from('profiles')
    .select('id, prenom, nom, genre, birth_date, ville, phone_country, verification_level, account_status, created_at', { count: 'exact' })
    .limit(PAR_PAGE);
  if (statut) req = req.eq('account_status', statut);
  if (niveau) req = req.gte('verification_level', niveau);
  if (terme) req = req.or(`prenom.ilike.%${terme}%,nom.ilike.%${terme}%,ville.ilike.%${terme}%`);
  for (const [colonne, sens] of TRI[tri].ordre) req = req.order(colonne, sens);
  const { data: membres, count } = await req.range((page - 1) * PAR_PAGE, page * PAR_PAGE - 1);
  const totalFiltre = count ?? 0;
  const pages = Math.max(1, Math.ceil(totalFiltre / PAR_PAGE));

  const lien = (o: { statut?: string; q?: string; niveau?: number; tri?: string; page?: number; vide?: boolean }) => {
    const p = new URLSearchParams();
    const st = o.statut ?? statut, qq = o.q ?? terme, nn = o.niveau ?? niveau, tt = o.tri ?? tri, pg = o.page ?? (o.vide ? 1 : page);
    if (st) p.set('statut', st); if (qq) p.set('q', qq); if (nn) p.set('niveau', String(nn)); if (tt !== 'recent') p.set('tri', tt); if (pg > 1) p.set('page', String(pg));
    const r = p.toString();
    return `/admin/membres${r ? `?${r}` : ''}`;
  };
  const retour = lien({ vide: true });

  return (
    <>
      <header className="adm-hero">
        <div>
          <p className="adm-sur">Communauté</p>
          <h1>Membres inscrits</h1>
          <p className="lede">{nombre(total)} membre(s) au total. Les emails et numéros de téléphone ne sont jamais affichés ici.</p>
        </div>
        <div className="adm-hero-actions">
          <form method="get" className="adm-row" style={{ gap: 8 }}>
            {statut && <input type="hidden" name="statut" value={statut} />}
            {niveau ? <input type="hidden" name="niveau" value={niveau} /> : null}
            {tri !== 'recent' && <input type="hidden" name="tri" value={tri} />}
            <label className="muted" htmlFor="q">Chercher</label>
            <input id="q" name="q" className="adm-input" defaultValue={terme} placeholder="Prénom, nom ou ville" />
            <button className="adm-btn" type="submit">Chercher</button>
          </form>
        </div>
      </header>
      {msg && MESSAGES[msg] && <div className={msg === 'erreur' ? 'adm-alert' : 'adm-ok'} role="status">{MESSAGES[msg]}</div>}

      <div className="adm-row">
        <div className="adm-chips" role="group" aria-label="Filtrer par statut">
          {STATUTS.map(([v, l]) => <Link key={v} href={lien({ statut: v, vide: true })} aria-current={statut === v}>{l}<span className="adm-n">{nombre(compteurs[v] ?? 0)}</span></Link>)}
        </div>
        <div className="adm-sp" />
        <form method="get" className="adm-row" style={{ gap: 8 }} aria-label="Trier">
          {statut && <input type="hidden" name="statut" value={statut} />}
          {terme && <input type="hidden" name="q" value={terme} />}
          {niveau ? <input type="hidden" name="niveau" value={niveau} /> : null}
          <label className="muted" htmlFor="tri">Trier</label>
          <select id="tri" name="tri" className="adm-select" defaultValue={tri}>
            {Object.entries(TRI).map(([v, t]) => <option key={v} value={v}>{t.label}</option>)}
          </select>
          <button className="adm-btn ghost sm" type="submit">OK</button>
        </form>
        <div className="adm-chips" role="group" aria-label="Filtrer par niveau de vérification">
          <Link href={lien({ niveau: 0, vide: true })} aria-current={!niveau}>Tout niveau</Link>
          {[1, 2, 3].map((n) => <Link key={n} href={lien({ niveau: n, vide: true })} aria-current={niveau === n}>Niveau ≥ {n}</Link>)}
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-card-head">
          <h2>{totalFiltre > 0 ? `${Math.min((page - 1) * PAR_PAGE + 1, totalFiltre)}–${Math.min(page * PAR_PAGE, totalFiltre)} sur ${nombre(totalFiltre)}` : 'Aucun membre'}</h2>
          <div className="adm-sp" />
          {(statut || terme || niveau) && <Link href="/admin/membres" className="muted">Réinitialiser les filtres</Link>}
        </div>
        {(membres ?? []).length === 0 ? <p className="adm-empty">Aucun membre ne correspond à ces filtres.</p> : (
          <div className="adm-table-wrap">
            <table>
              <thead>
                <tr>{['Membre', 'Pays', 'Vérification', 'Compte', 'Inscrit le', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {(membres ?? []).map((mb) => {
                  const classe = mb.account_status === 'active' ? 'good' : mb.account_status === 'pending' ? 'warn' : 'bad';
                  const estAdmin = mb.id === user.id || idsAdmins.has(mb.id);
                  return (
                    <tr key={mb.id}>
                      <td>
                        <div className="adm-membre">
                          <Avatar prenom={mb.prenom} nom={mb.nom} />
                          <span className="adm-membre-nom">
                            <Link href={`/admin/membres/${mb.id}`}><b>{mb.prenom ?? '—'} {mb.nom ?? ''}</b></Link>
                            <small>{age(mb.birth_date) ?? '—'} ans · {GENRE_LABEL[mb.genre ?? ''] ?? '—'} · {mb.ville ?? '—'}</small>
                          </span>
                        </div>
                      </td>
                      <td>{pays(mb.phone_country)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}><NiveauPoints niveau={mb.verification_level} label={`Niveau ${mb.verification_level} : ${NIVEAU_LABEL[mb.verification_level]}`} /> <span className="muted">{NIVEAU_LABEL[mb.verification_level]}</span></td>
                      <td><span className={`adm-pill ${classe}`}>{STATUT_COMPTE[mb.account_status] ?? mb.account_status}</span></td>
                      <td style={{ whiteSpace: 'nowrap' }}>{dateCourte(mb.created_at)}</td>
                      <td>
                        {estAdmin ? <span className="muted">Administrateur</span> : (
                          <div className="adm-actions">
                            <form action={changer} className="adm-row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                              <input type="hidden" name="id" value={mb.id} />
                              <input type="hidden" name="retour" value={retour} />
                              {mb.account_status === 'active' || mb.account_status === 'pending'
                                ? <><button className="adm-btn ghost sm" name="statut" value="suspended">Suspendre</button><button className="adm-btn danger sm" name="statut" value="banned">Bannir</button></>
                                : <button className="adm-btn sm" name="statut" value="active">Réactiver</button>}
                              <Link className="adm-btn ghost sm" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href={`/admin/membres/${mb.id}`}>Fiche</Link>
                            </form>
                            {mb.account_status === 'active' && (
                              <form action={offrir} className="adm-row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                                <input type="hidden" name="id" value={mb.id} />
                                <input type="hidden" name="retour" value={retour} />
                                <select className="adm-select" name="jours" defaultValue="30" aria-label={`Durée Premium offerte à ${mb.prenom ?? 'ce membre'}`} style={{ height: 36, fontSize: 13 }}>
                                  <option value="7">7 jours</option><option value="30">30 jours</option><option value="90">90 jours</option><option value="365">1 an</option>
                                </select>
                                <button className="adm-btn ghost sm" type="submit">Offrir Premium</button>
                              </form>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <nav className="adm-pager" aria-label="Pagination">
            <span className="muted">Page {page} / {pages}</span>
            {page > 1 && <Link href={lien({ page: page - 1 })}>← Précédent</Link>}
            {page < pages && <Link href={lien({ page: page + 1 })}>Suivant →</Link>}
          </nav>
        )}
      </div>
    </>
  );
}
