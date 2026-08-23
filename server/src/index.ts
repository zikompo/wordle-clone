import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import gameRouter from './routes/game.js';
import { createLobbyRouter } from './routes/lobby.js';
import { registerSocketHandlers } from './socket/handlers.js';
import { cleanupStaleLobbies } from './services/lobbyManager.js';

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// CLIENT_URL is a comma-separated list of allowed origins. An entry may use `*`
// as a single-label wildcard (e.g. https://*.vercel.app) to cover preview deploys.
const allowedOrigins: (string | RegExp)[] = CLIENT_URL.split(',')
  .map(origin => origin.trim().replace(/\/$/, ''))
  .filter(Boolean)
  .map(origin =>
    origin.includes('*')
      ? new RegExp(
          `^${origin.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^.]+')}$`
        )
      : origin
  );

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use('/api/game', gameRouter);
app.use('/api/lobby', createLobbyRouter(io));

registerSocketHandlers(io);

// Cleanup stale lobbies every 60 seconds
setInterval(() => {
  const cleaned = cleanupStaleLobbies();
  if (cleaned > 0) {
    console.log(`Cleaned up ${cleaned} stale lobbies`);
  }
}, 60_000);

httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
