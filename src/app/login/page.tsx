import { redirect } from 'next/navigation';
import { LoginForm } from './login-form';
import { AuthService } from '@/services/auth.service';
import { loginDestination } from '@/lib/login-navigation';

export default async function LoginPage({ searchParams }: { searchParams: { next?: string | string[] } }) {
  const user = await AuthService.getAuthenticatedSession();
  if (user) redirect(loginDestination(searchParams.next, user.role));

  const next = typeof searchParams.next === 'string' ? searchParams.next : undefined;
  const demoAccounts = process.env.NODE_ENV !== 'production' && process.env.DEMO_SEED === 'true';
  return <LoginForm next={next} demoAccounts={demoAccounts} />;
}
