import Link from 'next/link';
import type { ReactNode } from 'react';

/* ------------------------------------------------------------------ */
/*  Petits utilitaires de calcul (partagés par tous les graphiques)    */
/* ------------------------------------------------------------------ */

export type Pt = { x: string; y: number };

/** Arrondit un maximum à une « belle » valeur (1, 2, 2,5, 5 × 10^k) pour des graduations lisibles. */
export function beauMax(n: number): number {
  if (!(n > 0)) return 1;
  const k = 10 ** Math.floor(Math.log10(n));
  const r = n / k;
  return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * k;
}

/** Écart en % entre une période et la précédente ; null quand il n'y a pas de référence (« Nouveau »). */
export function variation(actuel: number, precedent: number | null | undefined): number | null {
  if (precedent === null || precedent === undefined) return null;
  if (precedent === 0) return actuel === 0 ? 0 : null;
  return Math.round(((actuel - precedent) / precedent) * 100);
}

/** « 12 345 » sans devise, « 12 345 FCFA » avec. */
export const fmtNombre = (n: number) => new Intl.NumberFormat('fr-FR').format(Number(n ?? 0));
export const fmtFcfa = (n: number) => `${fmtNombre(n)} FCFA`;

/** Date courte « 12 déc. » depuis « YYYY-MM-DD ». */
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const fmtJour = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${Number(m[3])} ${MOIS[Number(m[2]) - 1]}` : iso;
};
/** « déc. 2026 » depuis « YYYY-MM ». */
export const fmtMois = (ym: string) => {
  const m = /^(\d{4})-(\d{2})$/.exec(ym);
  return m ? `${MOIS[Number(m[2]) - 1]} ${m[1]}` : ym;
};

/* ------------------------------------------------------------------ */
/*  Tuile KPI (chiffre clé)                                            */
/* ------------------------------------------------------------------ */

export type Ton = 'neutre' | 'good' | 'warn' | 'bad';

export function Tuile({ label, valeur, sous, tendance, spark, href, ton = 'neutre', hero = false }: {
  label: string; valeur: ReactNode; sous?: ReactNode; tendance?: ReactNode; spark?: ReactNode; href?: string; ton?: Ton; hero?: boolean;
}) {
  const cls = `adm-tile${hero ? ' hero' : ''}${ton !== 'neutre' ? ` ${ton}` : ''}`;
  const corps = (
    <>
      <small className="adm-libelle">{label}</small>
      <b>{valeur}</b>
      {(tendance || sous) && <div className="adm-tile-bas">{tendance}{sous && <small className="muted">{sous}</small>}</div>}
      {spark && <div className="adm-spark" aria-hidden="true">{spark}</div>}
    </>
  );
  return href ? <Link href={href} className={cls}>{corps}</Link> : <div className={cls}>{corps}</div>;
}

/** Badge de variation : ▲ +12 % / ▼ -3 % / stable / Nouveau. */
export function Tendance({ actuel, precedent, texte }: { actuel: number; precedent?: number | null; texte?: string }) {
  const v = variation(actuel, precedent);
  const cls = v === null ? 'neuf' : v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
  const lib = v === null ? 'Nouveau' : v > 0 ? `+${v} %` : v < 0 ? `${v} %` : 'Stable';
  const fleche = v === null ? '✦' : v > 0 ? '▲' : v < 0 ? '▼' : '■';
  return <small className={`adm-tendance ${cls}`} title={texte}>{fleche} {lib}{texte && <span className="adm-tendance-txt"> · {texte}</span>}</small>;
}

/* ------------------------------------------------------------------ */
/*  Courbe lissée (aire) : inscriptions par jour, etc.                 */
/* ------------------------------------------------------------------ */

const W = 720;

/** Points -> chemin lissé (Catmull-Rom -> Bézier), ordonnées bornées à la zone de tracé pour éviter tout débordement. */
function cheminLisse(P: { X: number; Y: number }[], yMin: number, yMax: number): string {
  const borne = (y: number) => Math.min(Math.max(y, yMin), yMax);
  return P.reduce((acc, p, i) => {
    if (i === 0) return `M${p.X.toFixed(1)},${p.Y.toFixed(1)}`;
    const p0 = P[i - 2] ?? P[i - 1], p1 = P[i - 1], p3 = P[i + 1] ?? p;
    const c1x = p1.X + (p.X - p0.X) / 6, c1y = borne(p1.Y + (p.Y - p0.Y) / 6);
    const c2x = p.X - (p3.X - p1.X) / 6, c2y = borne(p.Y - (p3.Y - p1.Y) / 6);
    return `${acc} C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p.X.toFixed(1)},${p.Y.toFixed(1)}`;
  }, '');
}

export function Courbe({ points, hauteur = 230, couleur = '#4A0E2E', id, formatY = fmtNombre, libelles = 6 }: {
  points: Pt[]; hauteur?: number; couleur?: string; id: string; formatY?: (v: number) => string; libelles?: number;
}) {
  const H = hauteur, ml = 46, mr = 14, mt = 22, mb = 30;
  const n = Math.max(points.length, 2);
  const max = beauMax(Math.max(0, ...points.map((p) => p.y)));
  const x = (i: number) => ml + ((W - ml - mr) * i) / (n - 1);
  const y = (v: number) => mt + (H - mt - mb) * (1 - v / max);
  const P = points.map((p, i) => ({ X: x(i), Y: y(p.y) }));
  const ligne = cheminLisse(P, mt, H - mb);
  const aire = points.length ? `${ligne} L${x(points.length - 1).toFixed(1)},${H - mb} L${ml},${H - mb} Z` : '';
  const total = points.reduce((a, p) => a + p.y, 0);
  const pas = Math.max(1, Math.ceil((points.length - 1) / Math.max(libelles - 1, 1)));
  const graduations = 4;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="adm-chart" role="img" aria-label={`${points.length} points, total ${formatY(total)}, maximum ${formatY(max)} par jour`}>
      <defs>
        <linearGradient id={`${id}-aire`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={couleur} stopOpacity=".30" />
          <stop offset="1" stopColor={couleur} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-ligne`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A2470" />
          <stop offset="1" stopColor={couleur} />
        </linearGradient>
      </defs>
      {Array.from({ length: graduations + 1 }, (_, i) => {
        const t = i / graduations;
        const yy = mt + (H - mt - mb) * (1 - t);
        return (
          <g key={i}>
            <line x1={ml} x2={W - mr} y1={yy} y2={yy} stroke="rgba(74,14,46,.10)" strokeDasharray={i === 0 ? undefined : '3 4'} />
            <text x={ml - 8} y={yy + 4} textAnchor="end" fontSize="11" fontWeight="700" fill="#7A6670">{formatY(Math.round(max * t))}</text>
          </g>
        );
      })}
      {aire && <path d={aire} fill={`url(#${id}-aire)`} />}
      {points.length > 1 && <path d={ligne} fill="none" stroke={`url(#${id}-ligne)`} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />}
      {points.map((p, i) => (i % pas === 0 || i === points.length - 1) && (
        <text key={`l-${p.x}`} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} fontSize="11" fontWeight="700" fill="#7A6670">{fmtJour(p.x)}</text>
      ))}
      {points.map((p, i) => (
        <g className="adm-pt" key={p.x}>
          <rect x={x(i) - (W - ml - mr) / (n - 1) / 2} y={mt} width={(W - ml - mr) / (n - 1)} height={H - mt - mb} fill="transparent" />
          <line x1={x(i)} x2={x(i)} y1={P[i].Y} y2={H - mb} stroke={couleur} strokeOpacity=".35" strokeDasharray="3 3" />
          <circle cx={x(i)} cy={P[i].Y} r="3.5" fill="#fff" stroke={couleur} strokeWidth="2" />
          <text x={x(i)} y={P[i].Y - 11} textAnchor={i < 2 ? 'start' : i > points.length - 3 ? 'end' : 'middle'} fontSize="11.5" fontWeight="800" fill="#33081F">{fmtJour(p.x)} · {formatY(p.y)}</text>
          <title>{`${p.x} : ${formatY(p.y)}`}</title>
        </g>
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Sparkline (mini-courbe dans une tuile)                             */
/* ------------------------------------------------------------------ */

export function Sparkline({ valeurs, couleur = '#4A0E2E', id, largeur = 160, hauteur = 40 }: { valeurs: number[]; couleur?: string; id: string; largeur?: number; hauteur?: number }) {
  if (valeurs.length < 2) return null;
  const max = Math.max(1, ...valeurs);
  const n = valeurs.length;
  const P = valeurs.map((v, i) => ({ X: 2 + ((largeur - 4) * i) / (n - 1), Y: 4 + (hauteur - 8) * (1 - v / max) }));
  const ligne = cheminLisse(P, 2, hauteur - 2);
  return (
    <svg viewBox={`0 0 ${largeur} ${hauteur}`} width="100%" height={hauteur} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sp`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={couleur} stopOpacity=".28" />
          <stop offset="1" stopColor={couleur} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${ligne} L${largeur - 2},${hauteur} L2,${hauteur} Z`} fill={`url(#${id}-sp)`} />
      <path d={ligne} fill="none" stroke={couleur} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Histogramme vertical : revenus par mois, etc.                      */
/* ------------------------------------------------------------------ */

export function Histogramme({ barres, hauteur = 230, couleur = '#4A0E2E', id, formatY = fmtNombre, formatBarre, formatX = (s: string) => s }: {
  barres: Pt[]; hauteur?: number; couleur?: string; id: string; formatY?: (v: number) => string; formatBarre?: (v: number) => string; formatX?: (s: string) => string;
}) {
  const etiquette = formatBarre ?? formatY;
  const H = hauteur, ml = 50, mr = 10, mt = 26, mb = 30;
  const n = Math.max(barres.length, 1);
  const max = beauMax(Math.max(0, ...barres.map((b) => b.y)));
  const slot = (W - ml - mr) / n;
  const bw = Math.min(slot * 0.6, 52);
  const y = (v: number) => mt + (H - mt - mb) * (1 - v / max);
  const pas = n > 12 ? Math.ceil(n / 8) : 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="adm-chart" role="img" aria-label={`Histogramme : ${n} barres, maximum ${formatY(max)}`}>
      <defs>
        <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A2470" />
          <stop offset="1" stopColor={couleur} />
        </linearGradient>
      </defs>
      {Array.from({ length: 4 }, (_, i) => {
        const t = i / 3;
        const yy = mt + (H - mt - mb) * (1 - t);
        return (
          <g key={i}>
            <line x1={ml} x2={W - mr} y1={yy} y2={yy} stroke="rgba(74,14,46,.10)" strokeDasharray={i === 0 ? undefined : '3 4'} />
            <text x={ml - 8} y={yy + 4} textAnchor="end" fontSize="11" fontWeight="700" fill="#7A6670">{formatY(Math.round(max * t))}</text>
          </g>
        );
      })}
      {barres.map((b, i) => {
        const top = y(b.y);
        const h = Math.max(H - mb - top, b.y > 0 ? 2 : 0);
        const cx = ml + i * slot + slot / 2;
        const r = Math.min(7, h / 2);
        return (
          <g className="adm-bar" key={b.x}>
            <rect x={cx - bw / 2} y={top} width={bw} height={h} rx={r} fill={b.y ? `url(#${id}-bar)` : 'rgba(74,14,46,.08)'} />
            <rect x={cx - slot / 2} y={mt} width={slot} height={H - mt - mb} fill="transparent" />
            {n <= 14 && b.y > 0 && <text x={cx} y={top - 7} textAnchor="middle" fontSize="11" fontWeight="800" fill="#33081F">{etiquette(b.y)}</text>}
            {i % pas === 0 && <text x={cx} y={H - 9} textAnchor="middle" fontSize="11" fontWeight="700" fill="#7A6670">{formatX(b.x)}</text>}
            <title>{`${formatX(b.x)} : ${formatY(b.y)}`}</title>
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Classement en barres horizontales : pays, motifs…                  */
/* ------------------------------------------------------------------ */

export function Classement({ lignes, total, formatY = fmtNombre, vide = 'Aucune donnée.' }: {
  lignes: { label: string; n: number; couleur?: string; sous?: string }[]; total?: number; formatY?: (v: number) => string; vide?: string;
}) {
  if (!lignes.length) return <p className="adm-empty">{vide}</p>;
  const ref = Math.max(1, total ?? Math.max(...lignes.map((l) => l.n)));
  const base = total ?? Math.max(...lignes.map((l) => l.n), 1);
  return (
    <ol className="adm-classement">
      {lignes.map((l) => (
        <li key={l.label}>
          <span className="adm-cl-l">{l.label}{l.sous && <small>{l.sous}</small>}</span>
          <span className="adm-cl-bar" aria-hidden="true"><i style={{ width: `${(l.n / base) * 100}%`, background: l.couleur }} /></span>
          <span className="adm-cl-v"><b>{formatY(l.n)}</b>{total ? <small>{Math.round((l.n / ref) * 100)} %</small> : null}</span>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/*  Anneau (répartition) : statut des comptes…                          */
/* ------------------------------------------------------------------ */

export function Anneau({ segments, taille = 170, epaisseur = 20, centreTitre, centreSous, formatY = fmtNombre }: {
  segments: { label: string; n: number; couleur: string }[]; taille?: number; epaisseur?: number; centreTitre: string; centreSous?: string; formatY?: (v: number) => string;
}) {
  const total = segments.reduce((s, x) => s + x.n, 0);
  const r = (taille - epaisseur) / 2, c = 2 * Math.PI * r;
  let dec = 0;
  return (
    <div className="adm-anneau">
      <svg viewBox={`0 0 ${taille} ${taille}`} width={taille} height={taille} role="img" aria-label={segments.map((s) => `${s.label} : ${s.n}`).join(', ')}>
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke="rgba(74,14,46,.08)" strokeWidth={epaisseur} />
        {total > 0 && segments.map((s) => {
          const frac = s.n / total;
          const el = (
            <circle key={s.label} cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke={s.couleur} strokeWidth={epaisseur}
              strokeDasharray={`${Math.max(frac * c - 2, 0)} ${c}`} strokeDashoffset={-dec * c} transform={`rotate(-90 ${taille / 2} ${taille / 2})`}>
              <title>{`${s.label} : ${formatY(s.n)} (${Math.round(frac * 100)} %)`}</title>
            </circle>
          );
          dec += frac;
          return el;
        })}
        <text x={taille / 2} y={taille / 2 + 2} textAnchor="middle" fontSize="28" fontWeight="700" fontFamily="'Playfair Display',Georgia,serif" fill="#4A0E2E">{centreTitre}</text>
        {centreSous && <text x={taille / 2} y={taille / 2 + 22} textAnchor="middle" fontSize="12" fontWeight="700" fill="#7A6670">{centreSous}</text>}
      </svg>
      <ul className="adm-legende">
        {segments.map((s) => (
          <li key={s.label}><i style={{ background: s.couleur }} /><span>{s.label}</span><b>{formatY(s.n)}</b><small>{total ? `${Math.round((s.n / total) * 100)} %` : '—'}</small></li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Trois pastilles de niveau de vérification (● ● ○)                   */
/* ------------------------------------------------------------------ */

export function NiveauPoints({ niveau, label }: { niveau: number; label?: string }) {
  return (
    <span className="adm-niveau" role="img" aria-label={label ?? `Niveau ${niveau} sur 3`}>
      {[1, 2, 3].map((i) => <i key={i} className={i <= niveau ? 'on' : undefined} />)}
    </span>
  );
}

/** Bulle d'avatar à initiales (pas de photo affichée dans l'admin). */
export function Avatar({ prenom, nom }: { prenom?: string | null; nom?: string | null }) {
  const init = `${(prenom ?? '?').trim().charAt(0)}${(nom ?? '').trim().charAt(0)}`.toUpperCase();
  return <span className="adm-avatar" aria-hidden="true">{init}</span>;
}
