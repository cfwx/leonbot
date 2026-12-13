import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/security/SessionManager';
import { DiscordRestClient } from '@/lib/services/DiscordRestClient';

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
  const discord = new DiscordRestClient();
  const resources = await discord.getGuildResources(guildId);
  return NextResponse.json(resources);
}
