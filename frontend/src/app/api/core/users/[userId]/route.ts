import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { ROOT_ADMIN_DISCORD_ID, SessionManager } from '@/lib/security/SessionManager';
import { UserDocument } from '@/lib/types/domain';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
    const { userId } = await context.params;
    if (userId === ROOT_ADMIN_DISCORD_ID) {
      return NextResponse.json({ error: 'root_protected' }, { status: 403 });
    }
    const body = (await request.json()) as Partial<UserDocument>;
    const usersCol = await db.users();
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (body.username !== undefined) update.username = body.username;
    if (body.globalName !== undefined) update.globalName = body.globalName;
    if (body.email !== undefined) update.email = body.email;
    if (body.avatarUrl !== undefined) update.avatarUrl = body.avatarUrl;

    await usersCol.updateOne({ discordId: userId }, { $set: update });
    const updated = await usersCol.findOne({ discordId: userId });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
    const { userId } = await context.params;
    if (userId === ROOT_ADMIN_DISCORD_ID) {
      return NextResponse.json({ error: 'root_protected' }, { status: 403 });
    }
    await (await db.users()).deleteOne({ discordId: userId });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
