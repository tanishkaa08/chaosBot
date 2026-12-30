
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';


import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use the hosting provider's persistent storage path if configured.
// Otherwise, store the database in the project directory.
const dataDir = process.env.DATA_DIR ||
  path.resolve(__dirname, '../../data');

fs.mkdirSync(dataDir, { recursive: true });


const db = new Database(path.join(dataDir, 'chaosbot.sqlite'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    coins INTEGER NOT NULL DEFAULT 100,
    xp INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    last_daily TEXT
  );

  CREATE TABLE IF NOT EXISTS chat_memory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('user', 'model')),
    content TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ai_usage (
    user_id TEXT NOT NULL,
    usage_date TEXT NOT NULL,
    requests INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, usage_date)
  );

  CREATE TABLE IF NOT EXISTS krillion_sessions (
    user_id TEXT PRIMARY KEY,
    prompts TEXT NOT NULL,
    current_question INTEGER NOT NULL DEFAULT 0,
    score INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS riddles (
    user_id TEXT PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    hint TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS daily_krillion_questions (
    game_date TEXT PRIMARY KEY,
    prompts TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS daily_krillion_sessions (
    user_id TEXT NOT NULL,
    game_date TEXT NOT NULL,
    current_question INTEGER NOT NULL DEFAULT 0,
    score INTEGER NOT NULL DEFAULT 0,
    progress TEXT NOT NULL DEFAULT '[]',
    PRIMARY KEY (user_id, game_date)
  );

  CREATE TABLE IF NOT EXISTS daily_krillion_results (
    user_id TEXT NOT NULL,
    game_date TEXT NOT NULL,
    score INTEGER NOT NULL,
    progress TEXT NOT NULL,
    completed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, game_date)
  );
`);

export function getUser(userId) {
  db.prepare('INSERT OR IGNORE INTO users (user_id) VALUES (?)').run(userId);
  return db.prepare('SELECT * FROM users WHERE user_id = ?').get(userId);
}

export function addCoins(userId, amount) {
  getUser(userId);
  db.prepare('UPDATE users SET coins = MAX(0, coins + ?) WHERE user_id = ?')
    .run(amount, userId);
}

export function addXP(userId, amount) {
  getUser(userId);
  db.prepare('UPDATE users SET xp = xp + ? WHERE user_id = ?')
    .run(amount, userId);
}

export function claimDaily(userId) {
  const user = getUser(userId);
  const today = new Date().toISOString().slice(0, 10);

  if (user.last_daily === today) {
    return { success: false, user };
  }

  const yesterday = new Date(Date.now() - 86400000)
    .toISOString()
    .slice(0, 10);

  const streak = user.last_daily === yesterday ? user.streak + 1 : 1;
  const reward = 100 + Math.min(streak * 10, 200);

  db.prepare(`
    UPDATE users
    SET coins = coins + ?, xp = xp + 50, streak = ?, last_daily = ?
    WHERE user_id = ?
  `).run(reward, streak, today, userId);

  return { success: true, reward, streak, user: getUser(userId) };
}

export function getLeaderboard() {
  return db.prepare(`
    SELECT user_id, coins, xp, streak
    FROM users
    ORDER BY coins DESC, xp DESC
    LIMIT 10
  `).all();
}

export function saveChatMessage(userId, role, content) {
  db.prepare(`
    INSERT INTO chat_memory (user_id, role, content)
    VALUES (?, ?, ?)
  `).run(userId, role, content);

  db.prepare(`
    DELETE FROM chat_memory
    WHERE user_id = ?
    AND id NOT IN (
      SELECT id FROM chat_memory
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT 12
    )
  `).run(userId, userId);
}

export function getChatHistory(userId) {
  return db.prepare(`
    SELECT role, content
    FROM chat_memory
    WHERE user_id = ?
    ORDER BY id DESC
    LIMIT 12
  `).all(userId).reverse();
}

export function forgetUser(userId) {
  db.prepare('DELETE FROM chat_memory WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM riddles WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM krillion_sessions WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM daily_krillion_sessions WHERE user_id = ?').run(userId);
}

export function consumeAIRequest(userId) {
  const today = new Date().toISOString().slice(0, 10);

  db.prepare(`
    INSERT OR IGNORE INTO ai_usage (user_id, usage_date)
    VALUES (?, ?)
  `).run(userId, today);

  const row = db.prepare(`
    SELECT requests FROM ai_usage
    WHERE user_id = ? AND usage_date = ?
  `).get(userId, today);

  const limit = Number(process.env.AI_DAILY_LIMIT || 30);

  if (row.requests >= limit) return false;

  db.prepare(`
    UPDATE ai_usage
    SET requests = requests + 1
    WHERE user_id = ? AND usage_date = ?
  `).run(userId, today);

  return true;
}

// ---------------- DAILY KRILLION ----------------

// Questions are stored once per date and shared by every player.
export function getDailyKrillionQuestions(gameDate) {
  const row = db.prepare(`
    SELECT prompts FROM daily_krillion_questions
    WHERE game_date = ?
  `).get(gameDate);

  return row ? JSON.parse(row.prompts) : null;
}

// INSERT OR IGNORE prevents two users generating different daily sets
// if they start the game at nearly the same time.
export function saveDailyKrillionQuestions(gameDate, prompts) {
  db.prepare(`
    INSERT OR IGNORE INTO daily_krillion_questions (game_date, prompts)
    VALUES (?, ?)
  `).run(gameDate, JSON.stringify(prompts));

  return getDailyKrillionQuestions(gameDate);
}

export function getDailyKrillionSession(userId, gameDate) {
  return db.prepare(`
    SELECT * FROM daily_krillion_sessions
    WHERE user_id = ? AND game_date = ?
  `).get(userId, gameDate);
}

export function getLatestDailyKrillionSession(userId) {
  return db.prepare(`
    SELECT * FROM daily_krillion_sessions
    WHERE user_id = ?
    ORDER BY game_date DESC
    LIMIT 1
  `).get(userId);
}

export function createDailyKrillionSession(userId, gameDate) {
  db.prepare(`
    INSERT OR IGNORE INTO daily_krillion_sessions
      (user_id, game_date, current_question, score, progress)
    VALUES (?, ?, 0, 0, '[]')
  `).run(userId, gameDate);

  return getDailyKrillionSession(userId, gameDate);
}

export function updateDailyKrillionSession(
  userId,
  gameDate,
  currentQuestion,
  score,
  progress
) {
  db.prepare(`
    UPDATE daily_krillion_sessions
    SET current_question = ?, score = ?, progress = ?
    WHERE user_id = ? AND game_date = ?
  `).run(
    currentQuestion,
    score,
    JSON.stringify(progress),
    userId,
    gameDate
  );
}

export function getDailyKrillionResult(userId, gameDate) {
  return db.prepare(`
    SELECT * FROM daily_krillion_results
    WHERE user_id = ? AND game_date = ?
  `).get(userId, gameDate);
}

// Returns true only if this player is being recorded for the first time.
export function completeDailyKrillion(userId, gameDate, score, progress) {
  const transaction = db.transaction(() => {
    const result = db.prepare(`
      INSERT OR IGNORE INTO daily_krillion_results
        (user_id, game_date, score, progress)
      VALUES (?, ?, ?, ?)
    `).run(userId, gameDate, score, JSON.stringify(progress));

    db.prepare(`
      DELETE FROM daily_krillion_sessions
      WHERE user_id = ? AND game_date = ?
    `).run(userId, gameDate);

    return result.changes === 1;
  });

  return transaction();
}

// ---------------- RIDDLES ----------------

export function saveRiddle(userId, question, answer, hint) {
  db.prepare(`
    INSERT OR REPLACE INTO riddles (user_id, question, answer, hint)
    VALUES (?, ?, ?, ?)
  `).run(userId, question, answer, hint);
}

export function getRiddle(userId) {
  return db.prepare('SELECT * FROM riddles WHERE user_id = ?').get(userId);
}

export function deleteRiddle(userId) {
  db.prepare('DELETE FROM riddles WHERE user_id = ?').run(userId);
}
