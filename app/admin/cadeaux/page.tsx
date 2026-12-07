import type { CSSProperties } from 'react';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { fcfa, nombre, requireAdmin } from '@/lib/admin';
import { CODES_ILLUSTRES, iconeCadeau, imageCadeau } from '@/lib/cadeaux';

export const dynamic = 'force-dynamic';

const MESSAGES: Record<string, string> = {
  ok: 'Catalogue enregistré.',
  inactif: 'Cadeau désactivé : il n’apparaît plus dans le Fil, mais les cadeaux déjà envoyés restent enregistrés.',
  code: 'Code invalide (2 à 32 lettres minuscules, chiffres ou _).',
  prix: 'Prix invalide : multiple de 50, minimum 50 FCFA.',
  erreur: 'Enregistrement impossible. Recharge la page.',
};

/** Crée ou modifie une entrée du catalogue. Les règles (code, prix multiple de 100, icône) sont appliquées par admin_cadeau_sauver(). */
async function sauver(formData: FormData) {
  'use server';
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const prix = Number(formData.get('prix'));
  const ordre = Number(formData.get('ordre') ?? 0);
  const actif = formData.get('actif') === 'on';
  if (!Number.isInteger(prix) || prix < 50 || prix % 50 !== 0) redirect('/admin/cadeaux?m=prix');
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc('admin_cadeau_sauver', {
    p_id: id || null, p_code: String(formData.get('code') ?? ''), p_nom: String(formData.get('nom') ?? ''), p_prix: prix,
    p_icone: String(formData.get('icone') ?? ''), p_actif: actif, p_ordre: Number.isInteger(ordre) ? ordre : 0,
  });
  if (error) redirect(`/admin/cadeaux?m=${/code_invalide|icone_invalide/.test(error.message) ? 'code' : 'erreur'}`);
  revalidatePath('/admin/cadeaux');
  redirect(`/admin/cadeaux?m=${actif ? 'ok' : 'inactif'}`);
}

type Cadeau = { id: string; code: string; nom: string; prix_xof: number; icone: string; actif: boolean; ordre: number };
const champ: CSSProperties = { height: 40, border: '1px solid #E6D6CC', borderRadius: 10, padding: '0 10px', font: '600 14px Nunito,sans-serif', width: '100%', boxSizing: 'border-box' };

export default async function CadeauxAdmin({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  await requireAdmin();
  const db = supabaseAdmin();
  const [{ data: catalogue }, { data: params }, { data: stats }] = await Promise.all([
    db.from('cadeaux_catalogue').select('*').order('prix_xof').order('code'),
    db.from('parametres').select('cle,valeur').in('cle', ['cadeau_part_pct', 'cadeau_limite_jour', 'cadeau_plafond_xof_jour', 'cadeau_prestige_min_xof', 'cadeau_prestige_niveau']),
    db.rpc('admin_stats'),
  ]);
  const param = Object.fromEntries((params ?? []).map((p) => [p.cle, p.valeur])) as Record<string, number>;
  const pct = param.cadeau_part_pct ?? 20;
  const k = (stats as { kpis?: Record<string, number> } | null)?.kpis ?? {};

  return (
    <>
      <header>
        <h1>Cadeaux virtuels</h1>
        <p className="lede">
          Part plateforme <b>{pct} %</b> · limites anti-fraude : <b>{param.cadeau_limite_jour ?? 5}</b> cadeaux et <b>{fcfa(param.cadeau_plafond_xof_jour ?? 10000)}</b> par membre et par 24 h.
          {' '}Palier Prestige : dès <b>{fcfa(param.cadeau_prestige_min_xof ?? 75000)}</b>, profil certifié (niveau <b>{param.cadeau_prestige_niveau ?? 3}</b>) requis.
          {' '}{nombre(k.cadeaux_30j ?? 0)} cadeau(x) envoyé(s) sur 30 j · parts plateforme encaissées : <b>{fcfa(k.parts_plateforme_xof ?? 0)}</b>.
          Pour modifier un pourcentage ou une limite, mets à jour la table <code>parametres</code> (clés <code>cadeau_*</code>).
        </p>
      </header>
      {m && MESSAGES[m] && <div className={m === 'erreur' || m === 'code' || m === 'prix' ? 'adm-alert' : 'adm-ok'} role="status">{MESSAGES[m]}</div>}

      <section className="adm-card">
        <div className="adm-card-head"><h2 style={{ margin: 0, fontSize: 18 }}>Catalogue ({nombre((catalogue ?? []).length)})</h2><div className="adm-sp" /><span className="muted">Classés par valeur · prix multiple de 50 · net membre = prix − part</span></div>
        <div className="adm-table-wrap"><table>
          <thead><tr><th></th><th>Code</th><th>Nom</th><th className="num">Prix</th><th className="num">Part {pct} %</th><th className="num">Net membre</th><th>Icône</th><th className="num">Ordre</th><th>Actif</th><th></th></tr></thead>
          <tbody>{(catalogue ?? []).map((c: Cadeau) => {
            const part = Math.round((c.prix_xof * pct) / 100);
            return (
              <tr key={c.id}>
                <td style={{ width: 56 }} aria-hidden="true">{imageCadeau(c.icone) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imageCadeau(c.icone)} alt="" width={44} height={44} style={{ objectFit: 'contain', display: 'block' }} /> : <span style={{ fontSize: 22 }}>{iconeCadeau(c.icone)}</span>}<form action={sauver} id={`f-${c.id}`} /></td>
                <td><input form={`f-${c.id}`} name="code" defaultValue={c.code} required pattern="[a-z0-9_]{2,32}" style={champ} aria-label="Code" /></td>
                <td><input form={`f-${c.id}`} name="nom" defaultValue={c.nom} required maxLength={40} style={champ} aria-label="Nom" /></td>
                <td className="num"><input form={`f-${c.id}`} name="prix" type="number" step={50} min={50} defaultValue={c.prix_xof} required style={{ ...champ, width: 110 }} aria-label="Prix" /></td>
                <td className="num">{fcfa(part)}</td>
                <td className="num">{fcfa(c.prix_xof - part)}</td>
                <td><input form={`f-${c.id}`} name="icone" defaultValue={c.icone} required pattern="[a-z0-9_]{2,32}" style={{ ...champ, width: 100 }} aria-label="Icône" list="icones-cadeaux" /></td>
                <td className="num"><input form={`f-${c.id}`} name="ordre" type="number" defaultValue={c.ordre} style={{ ...champ, width: 70 }} aria-label="Ordre" /></td>
                <td><label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><input form={`f-${c.id}`} type="checkbox" name="actif" defaultChecked={c.actif} /> {c.actif ? 'Oui' : 'Non'}</label></td>
                <td>
                  <input form={`f-${c.id}`} type="hidden" name="id" value={c.id} />
                  <button form={`f-${c.id}`} className="adm-btn ghost sm" type="submit">Enregistrer</button>
                </td>
              </tr>
            );
          })}</tbody>
        </table></div>
        <datalist id="icones-cadeaux">{[...CODES_ILLUSTRES].map((i) => <option key={i} value={i}>{i}</option>)}</datalist>
        <p className="muted" style={{ margin: '10px 0 0', fontSize: 13 }}>Icône : code d’un visuel sticker 3D de <code>public/cadeaux/&lt;code&gt;-192.webp</code> ({[...CODES_ILLUSTRES].join(', ')}). Un code sans visuel affiche l’emoji de repli. Désactiver plutôt que supprimer : les cadeaux envoyés y font référence.</p>
      </section>

      <section className="adm-card" style={{ marginTop: 18 }}>
        <div className="adm-card-head"><h2 style={{ margin: 0, fontSize: 18 }}>Ajouter un cadeau</h2></div>
        <form action={sauver} className="adm-row" style={{ flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 120px' }}>Code<input name="code" required pattern="[a-z0-9_]{2,32}" placeholder="chocolat" style={champ} /></label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 140px' }}>Nom<input name="nom" required maxLength={40} style={champ} /></label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '0 0 120px' }}>Prix (FCFA)<input name="prix" type="number" step={50} min={50} required placeholder="1000" style={champ} /></label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '0 0 120px' }}>Icône<input name="icone" required pattern="[a-z0-9_]{2,32}" placeholder="rose" list="icones-cadeaux" style={champ} /></label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '0 0 90px' }}>Ordre<input name="ordre" type="number" defaultValue={(catalogue ?? []).length + 1} style={champ} /></label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, height: 40 }}><input type="checkbox" name="actif" defaultChecked /> Actif</label>
          <button className="adm-btn" type="submit">Ajouter</button>
        </form>
      </section>
    </>
  );
}
