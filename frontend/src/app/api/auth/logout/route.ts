import { NextResponse } from 'next/server';
import { SessionManager } from '@/lib/security/SessionManager';

export async function POST() {
  const sessions = new SessionManager();
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(sessions.userCookieName);
  return res;
}
