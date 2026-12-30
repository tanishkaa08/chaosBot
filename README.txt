CHAOSBOT 2.0 — INSTALLATION

REQUIREMENTS
- Node.js 20 or newer
- A Discord bot application and bot token
- A Gemini API key from Google AI Studio

INSTALL
1. Extract this ZIP.
2. Open the extracted chaosbot folder in a terminal.
3. Copy .env.example to a new file named .env.
4. Fill in DISCORD_TOKEN, CLIENT_ID, GUILD_ID and GEMINI_API_KEY.
5. Run: npm install
6. Run: npm run register
7. Run: npm start

COMMANDS
/chat       Talk to the AI companion
/daily      Claim daily coins and XP
/profile    View your profile
/leaderboard
/roast      Generate a playful AI roast
/krillion   Play the original seven-question rare-answer dive
/riddle     Generate a riddle
/solve      Answer your active riddle
/coinflip   Flip a coin
/forgetme   Clear your chat history and active personal games
/help       Show commands

NOTES
- The bot uses Gemini for generated content.
- AI request limits are per user per UTC day, configured by AI_DAILY_LIMIT.
- Player data is stored in data/chaosbot.sqlite.
- This is a fan-made rare-answer game inspired by the general format of Krillion.
  It is not affiliated with Krillion and does not use official Krillion scoring or data.
- Keep .env private. Never upload your API keys or Discord token.
- The bot does not read ordinary server messages; it responds to slash commands.
