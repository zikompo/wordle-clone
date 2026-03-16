import { useState, useCallback, useEffect, useRef } from 'react';
import { WORD_LENGTH } from '../lib/constants';
import * as api from '../lib/api';
import type { GuessResult, GameStatus, LetterState } from '../types';

interface GameState {
  gameId: string | null;
  guesses: GuessResult[];
  currentGuess: string;
  status: GameStatus;
  answer: string | null;
  error: string | null;
  isLoading: boolean;
  shaking: boolean;
  revealingRow: number | null;
}

const initialState: GameState = {
  gameId: null,
  guesses: [],
  currentGuess: '',
  status: 'in_progress',
  answer: null,
  error: null,
  isLoading: false,
  shaking: false,
  revealingRow: null,
};

export function useGame() {
  const [state, setState] = useState<GameState>(initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Auto-clear error and shake after 2s
  useEffect(() => {
    if (state.error) {
      const timer = setTimeout(() => {
        setState(prev => ({ ...prev, error: null, shaking: false }));
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [state.error]);

  // Clear revealing row after flip animation completes
  useEffect(() => {
    if (state.revealingRow !== null) {
      const timer = setTimeout(() => {
        setState(prev => ({ ...prev, revealingRow: null }));
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [state.revealingRow]);

  const getLetterStates = useCallback((): Map<string, LetterState> => {
    const map = new Map<string, LetterState>();
    for (const { guess, result } of state.guesses) {
      for (let i = 0; i < guess.length; i++) {
        const letter = guess[i].toUpperCase();
        const current = map.get(letter);
        const newState = result[i];
        if (
          newState === 'correct' ||
          (newState === 'present' && current !== 'correct') ||
          (newState === 'absent' && !current)
        ) {
          map.set(letter, newState);
        }
      }
    }
    return map;
  }, [state.guesses]);

  const startGame = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const { gameId } = await api.createGame();
      setState({ ...initialState, gameId, isLoading: false });
    } catch {
      setState(prev => ({ ...prev, isLoading: false, error: 'Failed to start game' }));
    }
  }, []);

  const addLetter = useCallback((letter: string) => {
    setState(prev => {
      if (prev.status !== 'in_progress' || prev.isLoading) return prev;
      if (prev.currentGuess.length >= WORD_LENGTH) return prev;
      return { ...prev, currentGuess: prev.currentGuess + letter.toLowerCase() };
    });
  }, []);

  const removeLetter = useCallback(() => {
    setState(prev => {
      if (prev.status !== 'in_progress' || prev.isLoading) return prev;
      if (prev.currentGuess.length === 0) return prev;
      return { ...prev, currentGuess: prev.currentGuess.slice(0, -1) };
    });
  }, []);

  const submitCurrentGuess = useCallback(async () => {
    const s = stateRef.current;
    if (!s.gameId || s.status !== 'in_progress' || s.isLoading) return;
    if (s.currentGuess.length !== WORD_LENGTH) {
      setState(prev => ({ ...prev, error: 'Not enough letters', shaking: true }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await api.submitGuess(s.gameId, s.currentGuess);
      setState(prev => ({
        ...prev,
        guesses: [...prev.guesses, { guess: data.guess, result: data.result }],
        currentGuess: '',
        status: data.status,
        answer: data.answer ?? null,
        isLoading: false,
        revealingRow: prev.guesses.length,
      }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to submit guess',
        shaking: true,
      }));
    }
  }, []);

  const handleKeyPress = useCallback(
    (key: string) => {
      const s = stateRef.current;
      if (s.status !== 'in_progress' || s.isLoading) return;
      if (key === 'ENTER' || key === 'Enter') {
        submitCurrentGuess();
      } else if (key === 'BACKSPACE' || key === 'Backspace') {
        removeLetter();
      } else if (/^[a-zA-Z]$/.test(key)) {
        addLetter(key);
      }
    },
    [submitCurrentGuess, removeLetter, addLetter]
  );

  // Physical keyboard listener
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      handleKeyPress(e.key);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleKeyPress]);

  return {
    gameId: state.gameId,
    guesses: state.guesses,
    currentGuess: state.currentGuess,
    status: state.status,
    answer: state.answer,
    error: state.error,
    isLoading: state.isLoading,
    shaking: state.shaking,
    revealingRow: state.revealingRow,
    letterStates: getLetterStates(),
    startGame,
    handleKeyPress,
  };
}
