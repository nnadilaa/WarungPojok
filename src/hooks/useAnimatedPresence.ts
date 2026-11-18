import { useState, useEffect } from 'react';

/**
 * Manages mount/unmount lifecycle for modals, dialogs, and drawers
 * so exit animations can complete smoothly before DOM removal.
 */
export function useAnimatedPresence(isOpen: boolean, exitDurationMs: number = 190) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
      return;
    }

    if (shouldRender) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, exitDurationMs);
      return () => clearTimeout(timer);
    }
  }, [isOpen, exitDurationMs, shouldRender]);

  return {
    shouldRender,
    isClosing,
  };
}
