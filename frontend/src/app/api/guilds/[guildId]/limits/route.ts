import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { PlanGuard } from '@/lib/services/PlanGuard';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ guildId: string }> }
) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { guildId } = await context.params;
  const db = new Database();
  const guard = new PlanGuard(db);

  const limits = await guard.getGuildLimits(guildId);
  const cooldown = await guard.checkSaveCooldown(guildId).catch(() => ({
    ok: true,
    retryAfterSeconds: 0,
  }));

  return NextResponse.json({
    limits,
    retryAfterSeconds: cooldown.retryAfterSeconds,
  });
}
