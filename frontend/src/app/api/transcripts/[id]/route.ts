import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'missing_transcript_id' }, { status: 400 });
  }

  const db = new Database();
  try {
    const doc = await (await db.transcripts()).findOne({ transcriptId: id });
    if (!doc) {
      return NextResponse.json({ error: 'transcript_expired' }, { status: 404 });
    }
    if (doc.expiresAt && new Date(doc.expiresAt).getTime() <= Date.now()) {
      return NextResponse.json({ error: 'transcript_expired' }, { status: 404 });
    }
    return NextResponse.json(doc);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
