'use client';
import { ShieldIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import { useMontant } from '@/components/Devise';
import { useQuotaCadeaux } from '@/lib/portefeuilleClient';

/**
 * Ligne de limites sous le solde, dans la feuille cadeau et le compositeur du Fil : « encore 4 cadeaux · 950 000 FCFA
 * sur 24 h », en rouge quand une des deux limites est atteinte (la base refuserait l'envoi : `limite_cadeaux`,
 * `plafond_atteint`). Fenêtre glissante de 24 h, comme `envoyer_cadeau` — jamais de faux espoir « jusqu'à minuit ».
 */
export function QuotaCadeau() {
  const t = useT();
  const montant = useMontant();
  const q = useQuotaCadeaux();
  if (!q) return null;
  const restantNb = Math.max(0, q.limite - q.nb);
  const restantXof = Math.max(0, q.plafond - q.xof);
  const epuise = restantNb === 0 || restantXof === 0;
  return (
    <p className={`fil-quota${epuise ? ' epuise' : ''}`}>
      <ShieldIcon size={14} />{' '}
      {restantNb === 0
        ? t('fil.quotaNbFull', { n: q.limite })
        : restantXof === 0
          ? t('fil.quotaXofFull', { x: montant(q.plafond) })
          : t.n('fil.quotaReste', restantNb, { x: montant(restantXof) })}
    </p>
  );
}
