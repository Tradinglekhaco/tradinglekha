import AuthPage from '@/components/auth-page';
import type { Metadata } from 'next';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Sign In | Tradinglekha',
  description: 'Sign in to your Tradinglekha trading journal account.',
};

export default function LoginPage() {
  return <AuthPage defaultMode="login" />;
}
