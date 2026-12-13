import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { DiscordRestClient } from '@/lib/services/DiscordRestClient';
import { EventLogger } from '@/lib/services/EventLogger';

export async function POST(request: NextRequest) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    code?: string;
    guildId?: string;
  };
  const normalizedCode = (body.code || '').trim().toUpperCase();
  const guildId = (body.guildId || '').trim();

  if (!normalizedCode || !guildId) {
    return NextResponse.json({ error: 'missing_code_or_server' }, { status: 400 });
  }

  const db = new Database();
  const discord = new DiscordRestClient();
  const logger = new EventLogger(db);

  try {
    const guilds = await discord.getManageableGuilds(session.accessToken);
    const targetGuild = guilds.find((g) => g.guildId === guildId);
    if (!targetGuild) {
      return NextResponse.json({ error: 'forbidden_server' }, { status: 403 });
    }

    const codesCol = await db.giftCodes();
    const now = new Date();
    const redeemed = await codesCol.findOneAndUpdate(
      {
        code: normalizedCode,
        active: true,
        $expr: { $lt: ['$uses', '$maxUses'] },
      },
      {
        $inc: { uses: 1 },
        $push: {
          redemptions: {
            userId: session.discordId,
            username: session.username,
            guildId,
            guildName: targetGuild.name,
            redeemedAt: now,
          },
        },
      },
      { returnDocument: 'after' }
    );

    if (!redeemed) {
      return NextResponse.json({ error: 'invalid_or_used_code' }, { status: 404 });
    }

    if (redeemed.uses >= redeemed.maxUses) {
      await codesCol.updateOne({ code: normalizedCode }, { $set: { active: false } });
    }

    const planExpiresAt =
      redeemed.durationDays > 0
        ? new Date(now.getTime() + redeemed.durationDays * 86400000)
        : null;

    await (await db.guilds()).updateOne(
      { guildId },
      {
        $set: {
          planSlug: redeemed.planSlug,
          planExpiresAt,
          name: targetGuild.name,
          updatedAt: now,
        },
        $setOnInsert: {
          guildId,
          ownerId: session.discordId,
          prefix: '!',
          commandMode: 'both',
          defaultLocale: 'en',
          autoLocale: true,
          defaultDeliveryMode: 'thread',
          staffRoleIds: [],
          staffUserIds: [],
          autoAddRoleIds: [],
          autoAddUserIds: [],
          excludeAutoAddUserIds: [],
        },
      },
      { upsert: true }
    );

    await logger.log(
      guildId,
      'plan_redeemed',
      session.discordId,
      session.username,
      `Redeemed ${normalizedCode} (${redeemed.planSlug.toUpperCase()})`
    );

    return NextResponse.json({
      ok: true,
      code: normalizedCode,
      planSlug: redeemed.planSlug,
      durationDays: redeemed.durationDays,
      guildId,
      guildName: targetGuild.name,
    });
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
