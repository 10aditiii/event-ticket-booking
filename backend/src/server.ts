import { createApp } from './app';
import { createDatabase } from './db/database';

// Configuration from environment variables, with sensible local defaults.
const PORT = Number(process.env.PORT) || 3000;
const DATABASE_PATH = process.env.DATABASE_PATH ?? 'event-booking.db';

const db = createDatabase(DATABASE_PATH);
const app = createApp({ db });

app.listen(PORT, () => {
  console.log(`🎟️  API listening on http://localhost:${PORT}`);
});