import 'dotenv/config';
import { DatabaseSeeder } from './DatabaseSeeder';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leonbot';

const seeder = new DatabaseSeeder(uri);
seeder.run().catch((err) => {
  console.error('Initialization failed:', err);
  process.exit(1);
});
