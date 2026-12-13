import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ assetId: string }> }
) {
  const { assetId } = await context.params;
  if (!assetId) {
    return NextResponse.json({ error: 'missing_asset_id' }, { status: 400 });
  }

  const db = new Database();
  try {
    const doc = await (await db.mediaAssets()).findOne({ assetId });
    if (!doc || !doc.data || !doc.mime) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }

    const bytes = Buffer.from(doc.data, 'base64');
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': doc.mime,
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
