import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { GuildDocument } from '@/lib/types/domain';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ guildId: string }> }
) {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
    const { guildId } = await context.params;
    const body = (await request.json()) as Partial<GuildDocument>;
    const col = await db.guilds();
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (body.planSlug !== undefined) update.planSlug = body.planSlug;
    if (body.limitOverrides !== undefined) update.limitOverrides = body.limitOverrides;
    if (body.prefix !== undefined) update.prefix = body.prefix;

    await col.updateOne({ guildId }, { $set: update });
    const updated = await col.findOne({ guildId });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
