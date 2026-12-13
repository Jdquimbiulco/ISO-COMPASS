import { redirect } from 'next/navigation';
import { AdminWorkspace } from '@/components/admin/admin-workspace';
import { loginRequiredUrl } from '@/lib/access';
import { AdminService } from '@/services/admin.service';
import { AuthService } from '@/services/auth.service';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await AuthService.getAuthenticatedSession();
  if (!user) redirect(loginRequiredUrl('/admin'));
  if (!AuthService.getPermissions(user.role).canManageUsers) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border bg-card p-6 text-sm">
        Esta sección requiere una cuenta administradora.
      </div>
    );
  }

  const { users, families } = await AdminService.getDashboardData();
  return <AdminWorkspace users={users} families={families} actorId={user.id} />;
}
