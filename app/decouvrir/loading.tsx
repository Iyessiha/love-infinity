import '@/app/membre.css';
import { Chargement } from '@/components/LogoAnime';

export default function Attente() {
  return (
    <main className="mb" style={{ height: '100dvh', display: 'flex' }}>
      <Chargement />
    </main>
  );
}
