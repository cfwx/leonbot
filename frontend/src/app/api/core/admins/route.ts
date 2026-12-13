import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { ROOT_ADMIN_DISCORD_ID, SessionManager } from '@/lib/security/SessionManager';

export async function POST(request: NextRequest) {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin || !admin.isRoot) {
      return NextResponse.json({ error: 'forbidden_root_only' }, { status: 403 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      discordId?: string;
      username?: string;
    };
    const discordId = (body.discordId || '').trim();
    if (!/^\d{15,22}$/.test(discordId)) {
      return NextResponse.json({ error: 'invalid_discord_id' }, { status: 400 });
    }
    if (discordId === ROOT_ADMIN_DISCORD_ID) {
      return NextResponse.json({ error: 'root_protected' }, { status: 400 });
    }

    const now = new Date();
    const doc = {
      discordId,
      username: body.username?.trim() || undefined,
      role: 'admin' as const,
      addedBy: admin.discordId,
      createdAt: now,
    };

    await (await db.admins()).updateOne(
      { discordId },
      { $set: doc },
      { upsert: true }
    );

    return NextResponse.json(doc, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin || !admin.isRoot) {
      return NextResponse.json({ error: 'forbidden_root_only' }, { status: 403 });
    }

    const discordId = (request.nextUrl.searchParams.get('discordId') || '').trim();
    if (!discordId || discordId === ROOT_ADMIN_DISCORD_ID) {
      return NextResponse.json({ error: 'root_protected' }, { status: 403 });
    }

    await (await db.admins()).deleteOne({ discordId, role: 'admin' });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
