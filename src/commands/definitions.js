import { SlashCommandBuilder } from 'discord.js';

export const commands = [
  new SlashCommandBuilder()
    .setName('chat')
    .setDescription('Talk to your AI chaos companion')
    .addStringOption(o =>
      o.setName('message')
        .setDescription('What do you want to say?')
        .setRequired(true)
        .setMaxLength(1500)
    ),

  new SlashCommandBuilder()
    .setName('daily')
    .setDescription('Collect your daily coins and XP'),

  new SlashCommandBuilder()
    .setName('profile')
    .setDescription('View your ChaosBot profile')
    .addUserOption(o =>
      o.setName('user')
        .setDescription('Whose profile?')
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('See the richest players'),

  new SlashCommandBuilder()
    .setName('roast')
    .setDescription('Ask AI for a playful roast')
    .addUserOption(o =>
      o.setName('user')
        .setDescription('Who should be roasted?')
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('krillion')
    .setDescription('Play a seven-question rare-answer game'),

  new SlashCommandBuilder()
    .setName('riddle')
    .setDescription('Get a fresh AI-generated riddle'),

  new SlashCommandBuilder()
    .setName('truth-or-dare')
    .setDescription('Play Truth or Dare'),

  new SlashCommandBuilder()
    .setName('would-you-rather')
    .setDescription('Play Would You Rather'),

  new SlashCommandBuilder()
    .setName('never-have-i-ever')
    .setDescription('Play Never Have I Ever'),

  new SlashCommandBuilder()
    .setName('coinflip')
    .setDescription('Flip a coin'),

  new SlashCommandBuilder()
    .setName('forgetme')
    .setDescription('Delete your saved AI conversation history'),

  new SlashCommandBuilder()
    .setName('help')
    .setDescription('See what ChaosBot can do')
].map(command => command.toJSON());