import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'Love Infinity – Ici, tout le monde est vrai';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const sPath = { fill: 'none', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

// Photo libre de droits (Unsplash) : une femme touchant le visage d'un homme en tenue traditionnelle. Crédit : Nasiru Othman.
const PHOTO_COUPLE = 'https://images.unsplash.com/photo-1793149216482-fd0b38df1ab4?auto=format&fit=crop&crop=faces&w=820&h=1040&q=80';

async function enDataUri(url: string): Promise<string | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const buf = await r.arrayBuffer();
    return `data:image/jpeg;base64,${Buffer.from(buf).toString('base64')}`;
  } catch { return null; }
}

export default async function Image() {
  const [marque, photo] = await Promise.all([
    readFile(join(process.cwd(), 'public/brand/mark.png')).then((b) => `data:image/png;base64,${b.toString('base64')}`),
    enDataUri(PHOTO_COUPLE),
  ]);

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: 'linear-gradient(160deg,#5A1A3E,#33081F)', fontFamily: 'sans-serif', overflow: 'hidden' }}>
        {/* Lueur décorative derrière la photo */}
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

        {/* Colonne droite : photo d'un vrai couple */}
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 2 }}>
          {photo ? (
            <div style={{ display: 'flex', position: 'relative', width: 380, height: 500, borderRadius: 32, overflow: 'hidden', boxShadow: '0 40px 80px rgba(0,0,0,.45)', transform: 'rotate(4deg)', border: '6px solid #FBF6EE' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} width={380} height={500} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
              <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, bottom: 0, height: 170, background: 'linear-gradient(0deg, rgba(26,14,19,.72), rgba(26,14,19,0))' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'absolute', left: 22, bottom: 22, background: '#F7B042', borderRadius: 999, padding: '9px 16px' }}>
                <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#4A0E2E" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                <div style={{ display: 'flex', fontSize: 16, fontWeight: 700, color: '#4A0E2E' }}>Profil vérifié</div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', width: 300, height: 300, borderRadius: 300, background: 'linear-gradient(150deg,#F2A65A,#C9582E)', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={130} height={130} viewBox="0 0 24 24" fill="#FBF6EE"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5.5 6.2 5.5c2 0 3.3 1.1 4.1 2.4l1.7 2.4 1.7-2.4c.8-1.3 2.1-2.4 4.1-2.4 3.2 0 5 3.1 3.7 6.3C19.5 16.4 12 21 12 21z" /></svg>
            </div>
          )}
        </div>
      </div>
    ),
    size,
  );
}
