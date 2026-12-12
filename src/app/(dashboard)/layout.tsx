import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { AuthService } from '@/services/auth.service';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await AuthService.getAuthenticatedSession();
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3 focus:text-gray-900">Ir al contenido</a>
      <Sidebar authenticated={Boolean(user)} isAdmin={user?.role === 'ADMIN'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header user={user} />
        <main id="contenido" className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
