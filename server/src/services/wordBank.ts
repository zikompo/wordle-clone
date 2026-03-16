import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const solutionsPath = join(__dirname, '../../data/solutions.txt');
const validGuessesPath = join(__dirname, '../../data/valid-guesses.txt');

const solutions = readFileSync(solutionsPath, 'utf-8')
  .split('\n')
  .map(w => w.trim().toLowerCase())
  .filter(w => w.length === 5);

const additionalGuesses = new Set(
  readFileSync(validGuessesPath, 'utf-8')
    .split('\n')
    .map(w => w.trim().toLowerCase())
    .filter(w => w.length === 5)
);

const allValidWords = new Set([...solutions, ...additionalGuesses]);

export function getRandomSolution(): string {
  return solutions[Math.floor(Math.random() * solutions.length)];
}

export function isValidGuess(word: string): boolean {
  return allValidWords.has(word.toLowerCase());
}
