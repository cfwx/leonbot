import { Suspense } from 'react';
import { TranscriptView } from '@/components/transcript/TranscriptView';

async function TranscriptContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TranscriptView transcriptId={id} />;
}

export default function TranscriptPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <TranscriptContent params={props.params} />
    </Suspense>
  );
}
