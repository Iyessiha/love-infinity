import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'Love Infinity – Ici, tout le monde est vrai';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const sPath = { fill: 'none', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export default async function Image() {
  const marque = `data:image/png;base64,${(await readFile(join(process.cwd(), 'public/brand/mark.png'))).toString('base64')}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: 'linear-gradient(160deg,#5A1A3E,#33081F)', fontFamily: 'sans-serif', overflow: 'hidden' }}>
        {/* Lueur décorative derrière le téléphone */}
        <div style={{ position: 'absolute', right: -120, top: -140, width: 620, height: 620, borderRadius: 620, background: 'radial-gradient(circle, rgba(247,176,66,.28), rgba(247,176,66,0) 68%)', display: 'flex' }} />

        {/* Colonne gauche : message */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 0 0 72px', width: 640, flexShrink: 0, zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={marque} width={72} height={63} alt="" />
            <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, color: '#FBF6EE' }}>Love Infinity</div>
          </div>
          <div style={{ display: 'flex', fontSize: 58, fontWeight: 700, lineHeight: 1.12, color: '#FBF6EE', marginTop: 26, maxWidth: 560 }}>
            Ici, tout le monde est vrai.
          </div>
          <div style={{ display: 'flex', fontSize: 24, color: '#E3C9D1', marginTop: 20, maxWidth: 520 }}>
            Rencontres vérifiées en Afrique de l&apos;Ouest et dans la diaspora.
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 36 }}>
            {['Profils vérifiés', 'Gratuit pour commencer'].map((label) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(251,246,238,.1)', border: '1.5px solid rgba(251,246,238,.22)', borderRadius: 999, padding: '10px 18px', fontSize: 17, color: '#FBF6EE' }}>
                <svg width={16} height={16} viewBox="0 0 24 24" {...sPath}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* Colonne droite : mockup de téléphone */}
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', width: 272, height: 544, borderRadius: 46, background: '#1A0E13', padding: 12, boxShadow: '0 40px 80px rgba(0,0,0,.45)', transform: 'rotate(5deg)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', borderRadius: 34, background: '#FBF6EE', overflow: 'hidden', position: 'relative' }}>
              {/* encoche */}
              <div style={{ display: 'flex', position: 'absolute', top: 8, left: '50%', marginLeft: -34, width: 68, height: 16, borderRadius: 10, background: '#1A0E13', zIndex: 3 }} />

              {/* barre d'app en-tête */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 0 12px', color: '#4A0E2E', fontSize: 15, fontWeight: 700 }}>Découvrir</div>

              {/* carte profil */}
              <div style={{ display: 'flex', flex: 1, margin: '0 14px 14px', borderRadius: 26, background: 'linear-gradient(150deg,#F2A65A,#C9582E)', position: 'relative', overflow: 'hidden' }}>
                <div style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width={92} height={92} viewBox="0 0 24 24" fill="rgba(255,255,255,.5)"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6z" /></svg>
                </div>
                <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, background: 'linear-gradient(0deg, rgba(26,14,19,.82), rgba(26,14,19,0))' }} />
                <div style={{ display: 'flex', position: 'absolute', left: 18, right: 18, bottom: 18, flexDirection: 'column' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', fontSize: 22, fontWeight: 700, color: '#fff' }}>Aïcha, 27</div>
                    <div style={{ display: 'flex', width: 22, height: 22, borderRadius: 22, background: '#F7B042', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#4A0E2E" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </div>
                  </div>
                  <div style={{ display: 'flex', fontSize: 14, color: 'rgba(255,255,255,.85)', marginTop: 4 }}>Abidjan, Côte d&apos;Ivoire</div>
                </div>
              </div>

              {/* boutons d'action */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 22, padding: '0 0 20px' }}>
                <div style={{ display: 'flex', width: 50, height: 50, borderRadius: 50, background: '#fff', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 14px rgba(0,0,0,.18)' }}>
                  <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#B4493F" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </div>
                <div style={{ display: 'flex', width: 58, height: 58, borderRadius: 58, background: 'linear-gradient(150deg,#F7B042,#E8873A)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 18px rgba(232,135,58,.45)' }}>
                  <svg width={26} height={26} viewBox="0 0 24 24" fill="#4A0E2E"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5.5 6.2 5.5c2 0 3.3 1.1 4.1 2.4l1.7 2.4 1.7-2.4c.8-1.3 2.1-2.4 4.1-2.4 3.2 0 5 3.1 3.7 6.3C19.5 16.4 12 21 12 21z" /></svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
