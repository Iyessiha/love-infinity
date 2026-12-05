/* eslint-disable @next/next/no-img-element */
/** Marque loveinfinity (cœur-ruban). `blanc` pour les fonds colorés. */
export function Logo({ width = 54, blanc = false }: { width?: number; blanc?: boolean }) {
  return <img src={blanc ? '/brand/mark-blanc.png' : '/brand/mark.png'} width={width} height={Math.round(width * 0.875)} alt="loveinfinity" decoding="async" />;
}

/**
 * Logo complet (cœur + nom + signature), fonds clairs — inscription et connexion.
 * Composé en HTML/CSS (le nom suit exactement la marque, contrairement à une image) ; `width` = largeur du cœur.
 */
export function LogoComplet({ width = 120 }: { width?: number }) {
  return (
    <div className="logo-complet" role="img" aria-label="loveinfinity – l’amour sans limites" style={{ '--logo-mark': `${width}px` } as React.CSSProperties}>
      <img src="/brand/mark.png" width={width} height={Math.round(width * 0.875)} alt="" decoding="async" />
      <b className="logo-complet-nom">loveinfinity</b>
      <small className="logo-complet-sig">L’amour sans limites</small>
    </div>
  );
}
