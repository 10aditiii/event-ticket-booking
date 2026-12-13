import express, { Express } from 'express';
import bcrypt from 'bcryptjs';
import type { DB } from './db/database';

/** Everything the app needs from the outside world. */
export interface AppDependencies {
  db: DB;
}

export function createApp({ db }: AppDependencies): Express {
  const app = express();

  // Parse JSON request bodies into req.body
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);

    const result = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email, passwordHash);

    res.status(201).json({
      user: { id: Number(result.lastInsertRowid), name, email, role: 'user' },
    });
  });

  return app;
}