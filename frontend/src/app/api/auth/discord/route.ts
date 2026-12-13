import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { SessionManager } from '@/lib/security/SessionManager';
import { DiscordRestClient } from '@/lib/services/DiscordRestClient';

export async function GET() {
  const discord = new DiscordRestClient();
  const sessions = new SessionManager();

  if (!discord.isOAuthConfigured()) {
    const base = process.env.APP_BASE_URL || 'http://localhost:3000';
    return NextResponse.redirect(`${base}/login?error=oauth_not_configured`);
  }

  const state = crypto.randomBytes(16).toString('hex');
  const res = NextResponse.redirect(discord.getAuthorizeUrl(state));
  res.cookies.set(sessions.oauthStateCookieName, state, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 300,
  });
  return res;
}
