import { NextResponse } from 'next/server';
import { COMMANDS_CATALOG, FALLBACK_PLANS } from '@/lib/data/commandsCatalog';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { DiscordRestClient } from '@/lib/services/DiscordRestClient';
import { BootstrapPayload, UserDocument } from '@/lib/types/domain';

export async function GET() {
  const db = new Database();
  const sessions = new SessionManager();
  const discord = new DiscordRestClient();

  const dbOnline = await db.isOnline();
  const oauthConfigured = discord.isOAuthConfigured();
  const session = await sessions.getUserSession();

  let plans = FALLBACK_PLANS;
  let user: UserDocument | null = null;
  let guilds: BootstrapPayload['guilds'] = [];
  const adminSession = await sessions.getVerifiedAdmin(db);

  if (dbOnline) {
    try {
      const dbPlans = await (await db.plans()).find({}).sort({ priceMonthly: 1 }).toArray();
      if (dbPlans.length > 0) {
        plans = dbPlans;
      }
      if (session) {
        user = await (await db.users()).findOne({ discordId: session.discordId });
      }
    } catch {
      plans = FALLBACK_PLANS;
    }
  }

  if (session?.accessToken) {
    guilds = await discord.getManageableGuilds(session.accessToken).catch(() => []);
    if (dbOnline && guilds.length > 0) {
      try {
        const guildDocs = await (await db.guilds())
          .find({ guildId: { $in: guilds.map((g) => g.guildId) } })
          .toArray();
        const planMap = new Map(guildDocs.map((g) => [g.guildId, g.planSlug || 'free']));
        guilds = guilds.map((g) => ({
          ...g,
          planSlug: planMap.get(g.guildId) || 'free',
        }));
      } catch {
        guilds = guilds.map((g) => ({ ...g, planSlug: 'free' }));
      }
    }
  }

  const payload: BootstrapPayload = {
    authenticated: Boolean(session && user),
    oauthConfigured,
    dbOnline,
    isAdmin: Boolean(adminSession),
    isRoot: Boolean(adminSession?.isRoot),
    user,
    plans,
    guilds,
    botEmojis: await discord.getApplicationEmojis(),
    commands: COMMANDS_CATALOG,
    botInviteUrl: discord.getBotInviteUrl(),
    supportServerUrl: process.env.NEXT_PUBLIC_SUPPORT_SERVER_URL || 'https://discord.gg/leon',
  };

  return NextResponse.json(payload);
}
