import { useState, useEffect } from 'react';

export function useCountdown(
  startedAt: number | null,
  durationMs: number,
  serverTimeDelta: number
): number | null {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    if (startedAt === null) {
      setRemainingMs(null);
      return;
    }

    const update = () => {
      const now = Date.now() - serverTimeDelta;
      const elapsed = now - startedAt;
      const remaining = Math.max(0, durationMs - elapsed);
      setRemainingMs(remaining);
    };

    update();
    const interval = setInterval(update, 100);
    return () => clearInterval(interval);
  }, [startedAt, durationMs, serverTimeDelta]);

  return remainingMs;
}
