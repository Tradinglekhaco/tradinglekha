import AuthPage from '@/components/auth-page';
import type { Metadata } from 'next';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Create Account | Tradinglekha',
  description: 'Create your free Tradinglekha trading journal account to start tracking execution discipline.',
};

export default function SignupPage() {
  return <AuthPage defaultMode="signup" />;
}
