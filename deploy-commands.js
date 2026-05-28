// deploy-commands.js
// Run this script ONCE (or after any command change) to register slash commands with Discord.
// Usage: node deploy-commands.js
//
// By default, commands are registered GLOBALLY (takes ~1 hour to propagate).
// For instant testing, set GUILD_ID in .env to deploy to a specific server only.

import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { join, dirname } from 'path';
import 'dotenv/config';

const __dirname = dirname(fileURLToPath(import.meta.url));

const commands = [];
const commandFiles = readdirSync(join(__dirname, 'commands')).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const mod = await import(pathToFileURL(join(__dirname, 'commands', file)).href);
  if (mod.data) {
    commands.push(mod.data.toJSON());
    console.log(`✅ Queued: /${mod.data.name}`);
  }
}

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

const clientId = process.env.CLIENT_ID;
const guildId  = process.env.GUILD_ID; // optional — set for dev/instant registration

try {
  console.log(`\n🚀 Registering ${commands.length} command(s)...`);

  let data;
  if (guildId) {
    // Guild-specific (instant — for development)
    data = await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      { body: commands }
    );
    console.log(`✅ Registered to guild ${guildId} (instant)`);
  } else {
    // Global (takes up to 1 hour to appear in all servers)
    data = await rest.put(
      Routes.applicationCommands(clientId),
      { body: commands }
    );
    console.log(`✅ Registered globally (may take up to 1 hour to appear)`);
  }

  console.log(`📋 Total registered: ${data.length} commands`);
} catch (err) {
  console.error('❌ Registration failed:', err);
}
