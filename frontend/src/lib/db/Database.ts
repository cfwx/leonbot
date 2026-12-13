import { Collection, Db, MongoClient } from 'mongodb';
import {
  AdminDocument,
  AuditEventDocument,
  GiftCodeDocument,
  GuildDocument,
  MediaAssetDocument,
  PlanDocument,
  TicketDocument,
  TicketPanelDocument,
  TranscriptDocument,
  UserDocument,
} from '../types/domain';

interface GlobalMongoCache {
  clientPromise?: Promise<MongoClient>;
}

const globalCache = globalThis as unknown as { __leonMongo?: GlobalMongoCache };

export class Database {
  private readonly uri: string;

  constructor() {
    this.uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leonbot';
  }

  private async getClient(): Promise<MongoClient> {
    if (!globalCache.__leonMongo) {
      globalCache.__leonMongo = {};
    }
    if (!globalCache.__leonMongo.clientPromise) {
      const client = new MongoClient(this.uri, {
        serverSelectionTimeoutMS: 2500,
        connectTimeoutMS: 2500,
      });
      globalCache.__leonMongo.clientPromise = client.connect().catch((err) => {
        if (globalCache.__leonMongo) {
          globalCache.__leonMongo.clientPromise = undefined;
        }
        throw err;
      });
    }
    return globalCache.__leonMongo.clientPromise;
  }

  async getDb(): Promise<Db> {
    const client = await this.getClient();
    return client.db();
  }

  async isOnline(): Promise<boolean> {
    try {
      const db = await this.getDb();
      await db.command({ ping: 1 });
      return true;
    } catch {
      return false;
    }
  }

  async plans(): Promise<Collection<PlanDocument>> {
    return (await this.getDb()).collection<PlanDocument>('plans');
  }

  async users(): Promise<Collection<UserDocument>> {
    return (await this.getDb()).collection<UserDocument>('users');
  }

  async guilds(): Promise<Collection<GuildDocument>> {
    return (await this.getDb()).collection<GuildDocument>('guilds');
  }

  async panels(): Promise<Collection<TicketPanelDocument>> {
    return (await this.getDb()).collection<TicketPanelDocument>('ticket_panels');
  }

  async tickets(): Promise<Collection<TicketDocument>> {
    return (await this.getDb()).collection<TicketDocument>('tickets');
  }

  async admins(): Promise<Collection<AdminDocument>> {
    return (await this.getDb()).collection<AdminDocument>('admins');
  }

  async auditLogs(): Promise<Collection<AuditEventDocument>> {
    return (await this.getDb()).collection<AuditEventDocument>('audit_logs');
  }

  async transcripts(): Promise<Collection<TranscriptDocument>> {
    return (await this.getDb()).collection<TranscriptDocument>('transcripts');
  }

  async mediaAssets(): Promise<Collection<MediaAssetDocument>> {
    return (await this.getDb()).collection<MediaAssetDocument>('media_assets');
  }

  async giftCodes(): Promise<Collection<GiftCodeDocument>> {
    return (await this.getDb()).collection<GiftCodeDocument>('gift_codes');
  }
}
