import { useEffect, useMemo, useState } from 'react';

export const useCountdown = (initialSeconds: number) => {
  const [remaining, setRemaining] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    setRemaining(initialSeconds);
    setIsRunning(false);
  }, [initialSeconds]);

  useEffect(() => {
    if (!isRunning || remaining <= 0) {
      return undefined;
    }

    const interval = setInterval(() => {
      setRemaining((current) => Math.max(current - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, remaining]);

  return useMemo(
    () => ({
      remaining,
      isRunning,
      start: () => setIsRunning(true),
      pause: () => setIsRunning(false),
      reset: (seconds = initialSeconds) => {
        setRemaining(seconds);
        setIsRunning(false);
      },
      setRemaining,
    }),
    [initialSeconds, isRunning, remaining],
  );
};
