import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { commands } from './commands/definitions.js';

for (const key of ['DISCORD_TOKEN', 'CLIENT_ID', 'GUILD_ID']) {
  if (!process.env[key]) throw new Error(`${key} is missing from .env`);
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

try {
  console.log('Registering ChaosBot commands...');
  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  );
  console.log(`Successfully registered ${commands.length} commands.`);
} catch (error) {
  console.error('Command registration failed:', error);
  process.exitCode = 1;
}
