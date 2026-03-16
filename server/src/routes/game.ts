import { Router } from 'express';
import { createGame, getGame, submitGuess } from '../services/gameLogic.js';
import { GameStateResponse, SubmitGuessResponse } from '../types.js';

const router = Router();

// POST /api/game — Create new game
router.post('/', (_req, res) => {
  const session = createGame();
  res.json({ gameId: session.id });
});

// GET /api/game/:id — Get game state
router.get('/:id', (req, res) => {
  const session = getGame(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }

  const response: GameStateResponse = {
    id: session.id,
    guesses: session.guesses,
    status: session.status,
    maxGuesses: session.maxGuesses,
  };

  // Only reveal answer when game is over
  if (session.status !== 'in_progress') {
    response.answer = session.answer;
  }

  res.json(response);
});

// POST /api/game/:id/guess — Submit a guess
router.post('/:id/guess', (req, res) => {
  const session = getGame(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }

  const { guess } = req.body;
  if (!guess || typeof guess !== 'string') {
    res.status(400).json({ error: 'Guess is required' });
    return;
  }

  const { error, result } = submitGuess(session, guess);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  const response: SubmitGuessResponse = {
    guess: result!.guess,
    result: result!.result,
    status: session.status,
  };

  if (session.status !== 'in_progress') {
    response.answer = session.answer;
  }

  res.json(response);
});

export default router;
