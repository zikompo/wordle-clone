import { useState, useRef } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { useGame } from './hooks/useGame';
import { useLobby } from './hooks/useLobby';
import { useTheme } from './hooks/useTheme';
import { HomeScreen } from './components/HomeScreen';
import { GameScreen } from './components/GameScreen';
import { NameEntryScreen } from './components/NameEntryScreen';
import { LobbyWaitingScreen } from './components/LobbyWaitingScreen';

type Screen = 'home' | 'name-entry' | 'lobby-waiting' | 'multiplayer-game' | 'solo-game';
type LobbyIntent = { action: 'create' } | { action: 'join'; code: string };

function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const lobbyIntentRef = useRef<LobbyIntent | null>(null);
  const game = useGame();
  const lobby = useLobby();
  const { theme, toggleTheme } = useTheme();

  // Navigate home with confirmation if game is active
  const handleNavigateHome = () => {
    // Check if active game is in progress
    const soloActive = screen === 'solo-game' && game.status === 'in_progress';
    const multiplayerActive = screen === 'multiplayer-game' && lobby.lobbyStatus === 'in_progress';

    if (soloActive || multiplayerActive) {
      const confirmed = window.confirm('Are you sure you want to leave? Your current game progress will be lost.');
      if (!confirmed) return;
    }

    // Leave lobby if in multiplayer/lobby-waiting
    if (screen === 'multiplayer-game' || screen === 'lobby-waiting') {
      lobby.leaveLobby();
    }
    lobbyIntentRef.current = null;
    setScreen('home');
  };

  // Transition to solo game
  const handleSoloPlay = async () => {
    await game.startGame();
    setScreen('solo-game');
  };

  // Multiplayer flow: home → name-entry
  const handleCreateLobby = () => {
    lobbyIntentRef.current = { action: 'create' };
    setScreen('name-entry');
  };

  const handleJoinLobby = (code: string) => {
    lobbyIntentRef.current = { action: 'join', code };
    setScreen('name-entry');
  };

  // Name entry → lobby-waiting
  const handleNameContinue = async (name: string) => {
    const intent = lobbyIntentRef.current;
    if (!intent) return;

    let success: boolean;
    if (intent.action === 'create') {
      success = await lobby.createLobby(name);
    } else {
      success = await lobby.joinLobby(intent.code, name);
    }
    if (success) setScreen('lobby-waiting');
  };

  const handleBackToHome = () => {
    lobbyIntentRef.current = null;
    lobby.leaveLobby();
    setScreen('home');
  };

  // Lobby waiting → multiplayer game (triggered by round_started via useLobby)
  // We detect this via lobby.lobbyStatus changing to 'in_progress'
  if (screen === 'lobby-waiting' && lobby.lobbyStatus === 'in_progress') {
    setScreen('multiplayer-game');
  }

  // Auto-navigate on reconnect: if lobby_state arrives while on home screen
  if (screen === 'home' && lobby.lobbyCode) {
    if (lobby.lobbyStatus === 'waiting') {
      setScreen('lobby-waiting');
    } else {
      setScreen('multiplayer-game');
    }
  }

  // If lobby goes back to round_complete → waiting for next round (stay on multiplayer-game to show results)
  // If lobby goes back to in_progress from round_complete → new round started (stay on multiplayer-game)

  // Handle leaving from lobby-waiting (no confirmation needed)
  const handleLeaveLobbyWaiting = () => {
    lobby.leaveLobby();
    lobbyIntentRef.current = null;
    setScreen('home');
  };

  return (
    <>
      {(() => {
        switch (screen) {
          case 'home':
            return (
              <HomeScreen
                onPlay={handleSoloPlay}
                isLoading={game.isLoading}
                onCreateLobby={handleCreateLobby}
                onJoinLobby={handleJoinLobby}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            );

          case 'name-entry':
            return (
              <NameEntryScreen
                onContinue={handleNameContinue}
                onBack={handleBackToHome}
                isLoading={lobby.isLoading}
                error={lobby.error}
                lobbyCode={lobbyIntentRef.current?.action === 'join' ? lobbyIntentRef.current.code : undefined}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            );

          case 'lobby-waiting':
            return lobby.lobbyCode ? (
              <LobbyWaitingScreen
                lobbyCode={lobby.lobbyCode}
                players={lobby.players}
                isHost={lobby.isHost}
                onStartGame={lobby.startRound}
                onLeave={handleLeaveLobbyWaiting}
                isLoading={lobby.isLoading}
                error={lobby.error}
                theme={theme}
                onToggleTheme={toggleTheme}
                onNavigateHome={handleLeaveLobbyWaiting}
                timerConfig={lobby.timerConfig}
                onUpdateTimerConfig={lobby.updateTimerConfig}
              />
            ) : (
              <HomeScreen
                onPlay={handleSoloPlay}
                isLoading={game.isLoading}
                onCreateLobby={handleCreateLobby}
                onJoinLobby={handleJoinLobby}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            );

          case 'multiplayer-game':
            return (
              <GameScreen
                guesses={lobby.guesses}
                currentGuess={lobby.currentGuess}
                status={lobby.status === 'won' ? 'won' : lobby.status === 'lost' ? 'lost' : 'in_progress'}
                answer={lobby.answer}
                error={lobby.error}
                shaking={lobby.shaking}
                revealingRow={lobby.revealingRow}
                letterStates={lobby.letterStates}
                onKeyPress={lobby.handleKeyPress}
                onPlayAgain={() => {}} // Handled by next round in multiplayer
                theme={theme}
                onToggleTheme={toggleTheme}
                onNavigateHome={handleNavigateHome}
                multiplayer={{
                  players: lobby.players,
                  localPlayerId: lobby.playerId!,
                  lobbyCode: lobby.lobbyCode!,
                  roundResults: lobby.roundResults,
                  isHost: lobby.isHost,
                  onNextRound: lobby.startRound,
                  cumulativeScores: lobby.cumulativeScores,
                  timerStartedAt: lobby.timerStartedAt,
                  timerDurationMs: lobby.timerConfig.durationMs,
                  serverTimeDelta: lobby.serverTimeDelta,
                  spectating: lobby.spectating,
                  onStartSpectating: lobby.startSpectating,
                  onStopSpectating: lobby.stopSpectating,
                  localPlayerFinished: lobby.status === 'won' || lobby.status === 'lost',
                  spectateRevealingRow: lobby.spectateRevealingRow,
                }}
              />
            );

          case 'solo-game':
            return (
              <GameScreen
                guesses={game.guesses}
                currentGuess={game.currentGuess}
                status={game.status}
                answer={game.answer}
                error={game.error}
                shaking={game.shaking}
                revealingRow={game.revealingRow}
                letterStates={game.letterStates}
                onKeyPress={game.handleKeyPress}
                onPlayAgain={game.startGame}
                theme={theme}
                onToggleTheme={toggleTheme}
                onNavigateHome={handleNavigateHome}
              />
            );
        }
      })()}
      <Analytics />
    </>
  );
}

export default App;
