import AdminNav from '@/components/AdminNav';
import { requireAdmin } from '@/lib/admin';
import './admin.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administration · loveinfinity', robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const { supabase } = admin;
  const [{ count: verifs }, { count: signalements }, { count: alertes }, { count: retraits }] = await Promise.all([
    supabase.from('verifications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    supabase.from('sorties').select('id', { count: 'exact', head: true }).eq('statut', 'accepte').eq('aide_traitee', false).or('bilan_proposeur.eq.aide,bilan_autre.eq.aide'),
    supabase.from('retraits').select('id', { count: 'exact', head: true }).eq('statut', 'en_attente'),
  ]);

  const { user } = admin;
  const groupes = [
    { items: [{ href: '/admin', label: 'Vue d’ensemble', icon: 'accueil' }] },
    {
      titre: 'Modération',
      items: [
        { href: '/admin/verifications', label: 'Vérifications', icon: 'verif', badge: verifs ?? 0 },
        { href: '/admin/signalements', label: 'Signalements', icon: 'alerte', badge: signalements ?? 0 },
        { href: '/admin/securite', label: 'Sécurité', icon: 'bouclier', badge: alertes ?? 0 },
      ],
    },
    {
      titre: 'Communauté',
      items: [
        { href: '/admin/membres', label: 'Membres', icon: 'membres' },
        { href: '/admin/comptes-en-attente', label: 'Comptes en attente', icon: 'membres' },
        { href: '/admin/stories', label: 'Stories', icon: 'stories' },
        { href: '/admin/officiel', label: 'Compte officiel', icon: 'stories' },
        { href: '/admin/attente', label: 'Liste d’attente', icon: 'attente' },
        { href: '/admin/notifications', label: 'Notifications', icon: 'annonces' },
      ],
    },
    {
      titre: 'Revenus',
      items: [
        { href: '/admin/paiements', label: 'Paiements', icon: 'paiements' },
        { href: '/admin/retraits', label: 'Retraits', icon: 'retraits', badge: retraits ?? 0 },
        { href: '/admin/cadeaux', label: 'Cadeaux', icon: 'cadeaux' },
        { href: '/admin/ambassadeurs', label: 'Ambassadeurs', icon: 'membres' },
        { href: '/admin/offres', label: 'Offres et promos', icon: 'offres' },
        { href: '/admin/annonces', label: 'Annonces', icon: 'annonces' },
        { href: '/admin/emails', label: 'Emails (aperçus)', icon: 'email' },
        { href: '/admin/pixels', label: 'Pixels & suivi', icon: 'pixels' },
      ],
    },
  ];

  return (
    <div className="adm">
      <AdminNav groupes={groupes} email={user.email} />
      <main className="adm-wrap">{children}</main>
    </div>
  );
}
