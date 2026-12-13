import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { DiscordRestClient } from '@/lib/services/DiscordRestClient';

export async function GET(request: NextRequest) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const guildId = request.nextUrl.searchParams.get('guildId');
  if (!guildId) {
    return NextResponse.json({ error: 'missing_guild_id' }, { status: 400 });
  }

  const db = new Database();
  const discord = new DiscordRestClient();

  try {
    const col = await db.tickets();
    const tickets = await col
      .find({ guildId })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    const openTickets = tickets.filter((tk) => tk.status === 'open');
    if (openTickets.length > 0) {
      const checks = await Promise.all(
        openTickets.map(async (tk) => ({
          ticketId: tk.ticketId,
          alive: await discord.checkChannelAlive(tk.channelId),
        }))
      );
      const staleIds = checks.filter((c) => !c.alive).map((c) => c.ticketId);
      if (staleIds.length > 0) {
        const now = new Date();
        await col
          .updateMany(
            { ticketId: { $in: staleIds } },
            { $set: { status: 'closed', closedAt: now } }
          )
          .catch(() => null);
        const staleSet = new Set(staleIds);
        for (const tk of tickets) {
          if (staleSet.has(tk.ticketId)) {
            tk.status = 'closed';
            tk.closedAt = now;
          }
        }
      }
    }

    return NextResponse.json(tickets);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
