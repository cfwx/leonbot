import { Suspense } from 'react';
import { LoginView } from '@/components/auth/LoginView';

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  return <LoginView errorCode={params.error} />;
}

export default function LoginPage(props: { searchParams: Promise<{ error?: string }> }) {
  return (
    <Suspense fallback={<LoginView />}>
      <LoginContent searchParams={props.searchParams} />
    </Suspense>
  );
}
