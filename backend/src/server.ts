import { createApp } from './app';

// Use the PORT environment variable if set (deployment platforms do this), else 3000.
const PORT = Number(process.env.PORT) || 3000;

const app = createApp();

app.listen(PORT, () => {
  console.log(`🎟️  API listening on http://localhost:${PORT}`);
});