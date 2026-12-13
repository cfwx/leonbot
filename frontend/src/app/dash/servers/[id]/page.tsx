import { Suspense } from 'react';
import { ServerDashboardView } from '@/components/dashboard/ServerDashboardView';

async function ServerDashboardContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ServerDashboardView serverId={id} />;
}

export default function ServerDashboardPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <ServerDashboardContent params={props.params} />
    </Suspense>
  );
}
