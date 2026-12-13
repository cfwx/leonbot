import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';

export async function GET() {
  const sessions = new SessionManager();
  const db = new Database();
  try {
    const userSession = await sessions.getUserSession();
    if (!userSession) {
      return NextResponse.json({ authenticated: false, loggedIn: false });
    }
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({
        authenticated: false,
        loggedIn: true,
        discordId: userSession.discordId,
      });
    }
    return NextResponse.json({
      authenticated: true,
      loggedIn: true,
      discordId: admin.discordId,
      username: admin.username,
      role: admin.role,
      isRoot: admin.isRoot,
    });
  } catch {
    return NextResponse.json({ authenticated: false, loggedIn: false });
  }
}
