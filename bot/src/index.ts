import 'dotenv/config';
import dns from 'node:dns';
import { GatewayIntentBits, Partials } from 'discord.js';
import { connectDatabase } from './database/index.js';
import { LeonClient } from './handlers/client.js';
import { Loader } from './handlers/loader.js';

dns.setServers(['1.1.1.1', '8.8.8.8']);

async function main(): Promise<void> {
  console.clear();
  await connectDatabase();

  const client = new LeonClient({
    intents: Object.values(GatewayIntentBits) as GatewayIntentBits[],
    partials: Object.values(Partials) as Partials[],
  });

  client.on('error', (error) => {
    console.error('[Discord Client Error]', error);
  });

  process.on('unhandledRejection', (error) => {
    console.error('[Unhandled Rejection]', error);
  });

  await new Loader(client).load();
  await client.login(process.env.BOT_TOKEN);
}

main();
