import mongoose from 'mongoose';

export * from './models/PlanModel.js';
export * from './models/UserModel.js';
export * from './models/GuildModel.js';
export * from './models/TicketPanelModel.js';
export * from './models/TicketModel.js';
export * from './models/TranscriptModel.js';
export * from './models/AuditEventModel.js';

export async function connectDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leonbot';
  try {
    await mongoose.connect(uri);
    console.log('[DB] Connected to database successfully');
  } catch (error) {
    console.error('[DB] Error connecting:', (error as Error).message);
  }
}
