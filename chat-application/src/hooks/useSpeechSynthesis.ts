import { useCallback, useEffect, useRef, useState } from 'react';

interface UseSpeechSynthesisResult {
  isSupported: boolean;
  isSpeaking: boolean;
  speakingId: string | null;
  speak: (id: string, text: string) => void;
  stop: () => void;
}

function getSpeechSynthesis(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null;
  return window.speechSynthesis ?? null;
}

export function useSpeechSynthesis(language: string = 'en-IN'): UseSpeechSynthesisResult {
  const synth = getSpeechSynthesis();
  const isSupported = synth !== null && typeof SpeechSynthesisUtterance !== 'undefined';

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const resetState = useCallback(() => {
    setIsSpeaking(false);
    setSpeakingId(null);
    utteranceRef.current = null;
  }, []);

  const stop = useCallback(() => {
    const currentSynth = getSpeechSynthesis();
    if (currentSynth) {
      try {
        currentSynth.cancel();
      } catch {
        // Ignore cancel errors.
      }
    }
    resetState();
  }, [resetState]);

  const speak = useCallback(
    (id: string, text: string) => {
      const currentSynth = getSpeechSynthesis();
      if (!currentSynth || typeof SpeechSynthesisUtterance === 'undefined') {
        return;
      }

      const trimmed = text.trim();
      if (!trimmed) return;

      // Stop any current playback before starting another.
      try {
        currentSynth.cancel();
      } catch {
        // Ignore cancel errors.
      }

      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = language;
      utterance.rate = 1;
      utterance.pitch = 1;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setSpeakingId(id);
      };

      utterance.onend = () => {
        // Only clear if this utterance is still the active one.
        if (utteranceRef.current === utterance) {
          resetState();
        }
      };

      utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
        // "canceled"/"interrupted" happen when we stop or start a new utterance.
        if (event.error === 'canceled' || event.error === 'interrupted') {
          if (utteranceRef.current === utterance) {
            resetState();
          }
          return;
        }
        if (utteranceRef.current === utterance) {
          resetState();
        }
      };

      utteranceRef.current = utterance;

      try {
        currentSynth.speak(utterance);
        // Some browsers (notably mobile Safari/older Chrome) can pause synthesis unexpectedly.
        // A resume() call is harmless when already speaking.
        if (typeof currentSynth.resume === 'function') {
          currentSynth.resume();
        }
      } catch {
        resetState();
      }
    },
    [language, resetState],
  );

  useEffect(() => {
    return () => {
      const currentSynth = getSpeechSynthesis();
      if (currentSynth) {
        try {
          currentSynth.cancel();
        } catch {
          // Ignore cleanup errors.
        }
      }
      utteranceRef.current = null;
    };
  }, []);

  // Safety: if speech ends externally (rare), keep state in sync.
  useEffect(() => {
    if (!isSupported) return;
    const currentSynth = getSpeechSynthesis();
    if (!currentSynth) return;

    const handleVoicesChanged = () => {
      // No-op: ensures voices are loaded in browsers that populate them async.
      // We intentionally rely on utterance.lang ('en-IN') as default.
      void currentSynth.getVoices();
    };

    if (typeof currentSynth.addEventListener === 'function') {
      currentSynth.addEventListener('voiceschanged', handleVoicesChanged);
      return () => {
        currentSynth.removeEventListener('voiceschanged', handleVoicesChanged);
      };
    }

    // Older browsers use onvoiceschanged.
    const previous = currentSynth.onvoiceschanged;
    currentSynth.onvoiceschanged = handleVoicesChanged;
    return () => {
      if (currentSynth.onvoiceschanged === handleVoicesChanged) {
        currentSynth.onvoiceschanged = previous;
      }
    };
  }, [isSupported]);

  return {
    isSupported,
    isSpeaking,
    speakingId,
    speak,
    stop,
  };
}
