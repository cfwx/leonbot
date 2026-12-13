import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const { code } = await context.params;
    const normalized = decodeURIComponent(code).trim().toUpperCase();
    await (await db.giftCodes()).deleteOne({ code: normalized });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
