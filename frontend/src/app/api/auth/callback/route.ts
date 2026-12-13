import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { DiscordRestClient } from '@/lib/services/DiscordRestClient';

export async function GET(request: NextRequest) {
  const base = process.env.APP_BASE_URL || 'http://localhost:3000';
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const sessions = new SessionManager();
  const savedState = request.cookies.get(sessions.oauthStateCookieName)?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${base}/login?error=invalid_oauth_state`);
  }

  const discord = new DiscordRestClient();
  const db = new Database();

  try {
    const token = await discord.exchangeCode(code);
    const profile = await discord.getCurrentUser(token.access_token);
    const usersCol = await db.users();
    const now = new Date();

    await usersCol.updateOne(
      { discordId: profile.discordId },
      {
        $set: {
          username: profile.username,
          globalName: profile.globalName,
          email: profile.email,
          avatarUrl: profile.avatarUrl,
          locale: profile.locale,
          updatedAt: now,
        },
        $setOnInsert: {
          discordId: profile.discordId,
          createdAt: now,
        },
      },
      { upsert: true }
    );

    const signed = sessions.encode({
      discordId: profile.discordId,
      username: profile.username,
      accessToken: token.access_token,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    const res = NextResponse.redirect(`${base}/dash/servers`);
    res.cookies.delete(sessions.oauthStateCookieName);
    res.cookies.set(sessions.userCookieName, signed, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.redirect(`${base}/login?error=oauth_exchange_failed`);
  }
}
