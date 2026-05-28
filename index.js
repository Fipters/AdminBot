import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { readdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { join, dirname } from 'path';
import { sheetsClient } from './utils/sheets/client.js';
import 'dotenv/config';

// ─── Validate environment ────────────────────────────────────────────────────
if (!process.env.DISCORD_TOKEN) {
  console.error('Missing DISCORD_TOKEN in .env');
  process.exit(1);
}
if (!process.env.CLIENT_ID) {
  console.error('Missing CLIENT_ID in .env');
  process.exit(1);
}

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Create client ────────────────────────────────────────────────────────────
// Intents: Guilds (slash commands), GuildMessages + MessageContent (voltigeon detection)
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.googleSheets = sheetsClient;

// ─── Load commands ────────────────────────────────────────────────────────────
client.commands = new Collection();

const commandFiles = readdirSync(join(__dirname, 'commands')).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const mod = await import(pathToFileURL(join(__dirname, 'commands', file)).href);
  if (!mod.data || !mod.execute) {
    console.warn(`Skipping ${file} - missing data or execute export`);
    continue;
  }
  client.commands.set(mod.data.name, mod);
  console.log(`Loaded command: /${mod.data.name}`);
}

// ─── Load events ─────────────────────────────────────────────────────────────
const eventFiles = readdirSync(join(__dirname, 'events')).filter(f => f.endsWith('.js'));

for (const file of eventFiles) {
  const event = (await import(pathToFileURL(join(__dirname, 'events', file)).href)).default;
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
  console.log(`Registered event: ${event.name}`);
}

client.login(process.env.DISCORD_TOKEN);