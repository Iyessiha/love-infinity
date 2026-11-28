/* eslint-disable @next/next/no-img-element */
/** Logo qui bat comme un cœur, avec deux ondes dorées. `blanc` pour fonds sombres. */
export function LogoAnime({ width = 92, blanc = false }: { width?: number; blanc?: boolean }) {
  return (
    <span className="li-anim" style={{ width, height: Math.round(width * 0.875) }} role="img" aria-label="Love Infinity">
      <img src={blanc ? '/brand/mark-blanc.png' : '/brand/mark.png'} width={width} height={Math.round(width * 0.875)} alt="" decoding="async" />
    </span>
  );
}

/** Écran d'attente (chargement des pages) : logo animé au centre. */
export function Chargement({ texte }: { texte?: string }) {
  return (
    <div className="li-attente" role="status" aria-live="polite" aria-busy="true">
      <LogoAnime />
      <span className="li-attente-t">{texte ?? 'Love Infinity'}</span>
    </div>
  );
}
