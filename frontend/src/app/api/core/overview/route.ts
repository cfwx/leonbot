import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { ROOT_ADMIN_DISCORD_ID, SessionManager } from '@/lib/security/SessionManager';
import { DiscordRestClient } from '@/lib/services/DiscordRestClient';
import { AdminDocument } from '@/lib/types/domain';

export async function GET() {
  const sessions = new SessionManager();
  const db = new Database();
  const discord = new DiscordRestClient();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const [users, plans, guilds, panels, tickets, giftCodes, admins, guildMetaMap] =
      await Promise.all([
        (await db.users()).find({}).sort({ createdAt: -1 }).toArray(),
        (await db.plans()).find({}).sort({ priceMonthly: 1 }).toArray(),
        (await db.guilds()).find({}).sort({ updatedAt: -1 }).toArray(),
        (await db.panels()).find({}).toArray(),
        (await db.tickets()).find({}).sort({ createdAt: -1 }).limit(150).toArray(),
        (await db.giftCodes()).find({}).sort({ createdAt: -1 }).toArray(),
        (await db.admins()).find({}).sort({ createdAt: 1 }).toArray(),
        discord.getBotGuildMetaMap(),
      ]);

    const userMap = new Map(users.map((u) => [u.discordId, u]));
    const enrichedUsers = await Promise.all(
      users.map(async (u) => {
        if (u.avatarUrl) return u;
        const meta = await discord.getBotUserMeta(u.discordId);
        return meta
          ? { ...u, avatarUrl: meta.avatarUrl, globalName: u.globalName || meta.globalName }
          : u;
      })
    );

    const enrichedGuilds = guilds.map((g) => {
      const live = guildMetaMap.get(g.guildId);
      if (!live) return g;
      return {
        ...g,
        name: g.name || live.name,
        iconUrl: live.iconUrl || g.iconUrl,
      };
    });

    const hasRoot = admins.some((a) => a.discordId === ROOT_ADMIN_DISCORD_ID);
    const rawAdmins: AdminDocument[] = hasRoot
      ? admins
      : [{ discordId: ROOT_ADMIN_DISCORD_ID, role: 'root' }, ...admins];

    const enrichedAdmins = await Promise.all(
      rawAdmins.map(async (a) => {
        const known = userMap.get(a.discordId);
        if (known?.avatarUrl) {
          return {
            ...a,
            username: a.username || known.globalName || known.username,
            avatarUrl: known.avatarUrl,
          };
        }
        const meta = await discord.getBotUserMeta(a.discordId);
        return meta
          ? {
              ...a,
              username: a.username || meta.globalName || meta.username,
              avatarUrl: meta.avatarUrl,
            }
          : a;
      })
    );

    return NextResponse.json({
      isRoot: admin.isRoot,
      admins: enrichedAdmins,
      users: enrichedUsers,
      plans,
      guilds: enrichedGuilds,
      panels,
      tickets,
      giftCodes,
    });
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}