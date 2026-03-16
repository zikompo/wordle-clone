interface CountdownTimerProps {
  remainingMs: number;
}

export function CountdownTimer({ remainingMs }: CountdownTimerProps) {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const display = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  let colorClass = 'text-text-primary';
  if (remainingMs < 10000) {
    colorClass = 'text-text-error animate-pulse';
  } else if (remainingMs < 30000) {
    colorClass = 'text-present';
  }

  return (
    <div className={`text-center font-mono font-bold text-lg ${colorClass}`}>
      {display}
    </div>
  );
}
