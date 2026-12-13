import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { Database } from '../db/Database';

export const ROOT_ADMIN_DISCORD_ID = '1532952434719064184';

export interface UserSessionPayload {
  discordId: string;
  username: string;
  accessToken: string;
  exp: number;
}

export interface AdminSessionPayload {
  discordId: string;
  username: string;
  role: 'root' | 'admin';
  isRoot: boolean;
}

export class SessionManager {
  private readonly secret: string;
  readonly userCookieName = 'leon_session';
  readonly oauthStateCookieName = 'leon_oauth_state';

  constructor() {
    this.secret = process.env.SESSION_SECRET || 'leon-dev-fallback-secret';
  }

  private sign(data: string): string {
    return crypto.createHmac('sha256', this.secret).update(data).digest('base64url');
  }

  encode<T extends object>(payload: T): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = this.sign(encoded);
    return `${encoded}.${sig}`;
  }

  decode<T extends { exp?: number }>(token?: string): T | null {
    if (!token) {
      return null;
    }
    const parts = token.split('.');
    if (parts.length !== 2) {
      return null;
    }
    const [encoded, sig] = parts;
    const expected = this.sign(encoded);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
      if (parsed.exp && Date.now() > parsed.exp) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async getUserSession(): Promise<UserSessionPayload | null> {
    const store = await cookies();
    const raw = store.get(this.userCookieName)?.value;
    return this.decode<UserSessionPayload>(raw);
  }

  async getVerifiedAdmin(db: Database): Promise<AdminSessionPayload | null> {
    const session = await this.getUserSession();
    if (!session) {
      return null;
    }
    if (session.discordId === ROOT_ADMIN_DISCORD_ID) {
      return {
        discordId: session.discordId,
        username: session.username,
        role: 'root',
        isRoot: true,
      };
    }
    try {
      const admin = await (await db.admins()).findOne({
        discordId: session.discordId,
        role: 'admin',
      });
      if (!admin) {
        return null;
      }
      return {
        discordId: session.discordId,
        username: session.username,
        role: 'admin',
        isRoot: false,
      };
    } catch {
      return null;
    }
  }
}
