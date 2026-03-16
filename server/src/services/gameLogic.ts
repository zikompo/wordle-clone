import { v4 as uuidv4 } from 'uuid';
import { GameSession, GuessResult, LetterResult } from '../types.js';
import { getRandomSolution, isValidGuess } from './wordBank.js';

const games = new Map<string, GameSession>();

export function evaluateGuess(guess: string, answer: string): LetterResult[] {
  const result: LetterResult[] = Array(5).fill('absent');
  const answerChars = answer.split('');
  const guessChars = guess.split('');
  const used = Array(5).fill(false);

  // First pass: mark correct (green)
  for (let i = 0; i < 5; i++) {
    if (guessChars[i] === answerChars[i]) {
      result[i] = 'correct';
      used[i] = true;
    }
  }

  // Second pass: mark present (yellow)
  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    for (let j = 0; j < 5; j++) {
      if (!used[j] && guessChars[i] === answerChars[j]) {
        result[i] = 'present';
        used[j] = true;
        break;
      }
    }
  }

  return result;
}

export function createGame(): GameSession {
  const session: GameSession = {
    id: uuidv4(),
    answer: getRandomSolution(),
    guesses: [],
    status: 'in_progress',
    maxGuesses: 6,
  };
  games.set(session.id, session);
  return session;
}

export function getGame(id: string): GameSession | undefined {
  return games.get(id);
}

export function submitGuess(
  session: GameSession,
  guess: string
): { error?: string; result?: GuessResult } {
  if (session.status !== 'in_progress') {
    return { error: 'Game is already over' };
  }

  const normalizedGuess = guess.toLowerCase();

  if (normalizedGuess.length !== 5) {
    return { error: 'Guess must be 5 letters' };
  }

  if (!isValidGuess(normalizedGuess)) {
    return { error: 'Not a valid word' };
  }

  const letterResults = evaluateGuess(normalizedGuess, session.answer);
  const guessResult: GuessResult = { guess: normalizedGuess, result: letterResults };
  session.guesses.push(guessResult);

  if (normalizedGuess === session.answer) {
    session.status = 'won';
  } else if (session.guesses.length >= session.maxGuesses) {
    session.status = 'lost';
  }

  return { result: guessResult };
}
