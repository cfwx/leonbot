import { Db, MongoClient } from 'mongodb';

export const ROOT_ADMIN_DISCORD_ID = '1532952434719064184';

export interface PlanLimits {
  maxPanels: number;
  maxContainersPerMessage: number;
  maxEmbedsPerMessage: number;
  maxSelectOptions: number;
  maxButtonsPerPanel: number;
  maxOpenTicketsPerUser: number;
  saveCooldownSeconds: number;
  transcriptRetentionHours: number;
  allowComponentsV2: boolean;
  allowCategoryMode: boolean;
  allowTranscripts: boolean;
  allowCustomPrefix: boolean;
  allowCustomMessages: boolean;
}

export interface PlanSeed {
  slug: 'free' | 'plus' | 'ultra';
  name: string;
  priceMonthly: number;
  badgeColor: string;
  limits: PlanLimits;
}

export class DatabaseSeeder {
  private client: MongoClient;
  private db: Db | null = null;

  constructor(private readonly uri: string) {
    this.client = new MongoClient(this.uri);
  }

  async connect(): Promise<void> {
    await this.client.connect();
    this.db = this.client.db();
  }

  private getDb(): Db {
    if (!this.db) {
      throw new Error('Database connection is not initialized');
    }
    return this.db;
  }

  async ensureIndexes(): Promise<void> {
    const db = this.getDb();
    await db.collection('plans').createIndex({ slug: 1 }, { unique: true });
    await db.collection('users').createIndex({ discordId: 1 }, { unique: true });
    await db.collection('guilds').createIndex({ guildId: 1 }, { unique: true });

    const adminsCol = db.collection('admins');
    await adminsCol.dropIndex('username_1').catch(() => null);
    await adminsCol.deleteMany({ discordId: { $exists: false } }).catch(() => null);
    await adminsCol.createIndex({ discordId: 1 }, { unique: true });

    await db.collection('ticket_panels').createIndex({ guildId: 1 });
    await db.collection('tickets').createIndex({ guildId: 1, openerId: 1, status: 1 });
    await db.collection('audit_logs').createIndex({ guildId: 1, createdAt: -1 });
    await db.collection('transcripts').createIndex({ transcriptId: 1 }, { unique: true });
    await db.collection('transcripts').createIndex({ guildId: 1, createdAt: -1 });
    await db.collection('transcripts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await db.collection('media_assets').createIndex({ assetId: 1 }, { unique: true });
    await db.collection('media_assets').createIndex({ panelId: 1 });
    await db.collection('gift_codes').createIndex({ code: 1 }, { unique: true });
  }

  async seedPlans(): Promise<void> {
    const db = this.getDb();
    const plans: PlanSeed[] = [
      {
        slug: 'free',
        name: 'Free',
        priceMonthly: 0,
        badgeColor: '#64748b',
        limits: {
          maxPanels: 1,
          maxContainersPerMessage: 1,
          maxEmbedsPerMessage: 1,
          maxSelectOptions: 3,
          maxButtonsPerPanel: 2,
          maxOpenTicketsPerUser: 1,
          saveCooldownSeconds: 60,
          transcriptRetentionHours: 0,
          allowComponentsV2: true,
          allowCategoryMode: true,
          allowTranscripts: false,
          allowCustomPrefix: false,
          allowCustomMessages: false,
        },
      },
      {
        slug: 'plus',
        name: 'Plus',
        priceMonthly: 9.9,
        badgeColor: '#3080ff',
        limits: {
          maxPanels: 5,
          maxContainersPerMessage: 3,
          maxEmbedsPerMessage: 4,
          maxSelectOptions: 10,
          maxButtonsPerPanel: 10,
          maxOpenTicketsPerUser: 3,
          saveCooldownSeconds: 60,
          transcriptRetentionHours: 24,
          allowComponentsV2: true,
          allowCategoryMode: true,
          allowTranscripts: true,
          allowCustomPrefix: true,
          allowCustomMessages: true,
        },
      },
      {
        slug: 'ultra',
        name: 'Ultra',
        priceMonthly: 19.9,
        badgeColor: '#54a2ff',
        limits: {
          maxPanels: 25,
          maxContainersPerMessage: 6,
          maxEmbedsPerMessage: 10,
          maxSelectOptions: 25,
          maxButtonsPerPanel: 25,
          maxOpenTicketsPerUser: 10,
          saveCooldownSeconds: 60,
          transcriptRetentionHours: 168,
          allowComponentsV2: true,
          allowCategoryMode: true,
          allowTranscripts: true,
          allowCustomPrefix: true,
          allowCustomMessages: true,
        },
      },
    ];

    const now = new Date();
    for (const plan of plans) {
      await db.collection('plans').updateOne(
        { slug: plan.slug },
        {
          $set: {
            name: plan.name,
            priceMonthly: plan.priceMonthly,
            badgeColor: plan.badgeColor,
            limits: plan.limits,
            updatedAt: now,
          },
          $setOnInsert: {
            slug: plan.slug,
            createdAt: now,
          },
        },
        { upsert: true }
      );
    }
  }

  async seedAdmin(): Promise<void> {
    const db = this.getDb();
    const now = new Date();
    await db.collection('admins').updateOne(
      { discordId: ROOT_ADMIN_DISCORD_ID },
      {
        $set: {
          role: 'root',
          updatedAt: now,
        },
        $setOnInsert: {
          discordId: ROOT_ADMIN_DISCORD_ID,
          createdAt: now,
        },
      },
      { upsert: true }
    );
  }

  async run(): Promise<void> {
    try {
      await this.connect();
      await this.ensureIndexes();
      await this.seedPlans();
      await this.seedAdmin();
      console.log('Leon MongoDB initialization complete');
    } finally {
      await this.close();
    }
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}
