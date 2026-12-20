import { useCallback, useEffect, useRef, useState } from 'react';

interface UseSpeechRecognitionOptions {
  language?: string;
  onTranscript: (transcript: string) => void;
  onError?: (message: string) => void;
}

interface UseSpeechRecognitionResult {
  isSupported: boolean;
  isListening: boolean;
  start: () => void;
  stop: () => void;
  error: string | null;
  clearError: () => void;
}

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

function getErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was denied. Please allow microphone permission and try again.';
    case 'audio-capture':
      return 'No microphone was found. Please check your microphone and try again.';
    case 'no-speech':
      return 'No speech was detected. Please try speaking again.';
    case 'network':
      return 'A network error occurred during speech recognition. Please try again.';
    case 'language-not-supported':
      return 'The selected speech recognition language is not supported in this browser.';
    case 'aborted':
      return 'Voice input was stopped.';
    default:
      return 'Speech recognition encountered an error. Please try again.';
  }
}

export function useSpeechRecognition({
  language = 'en-IN',
  onTranscript,
  onError,
}: UseSpeechRecognitionOptions): UseSpeechRecognitionResult {
  const RecognitionCtor = getSpeechRecognitionConstructor();
  const isSupported = RecognitionCtor !== null;

  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isListeningRef = useRef(false);
  const shouldBeListeningRef = useRef(false);
  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const setListeningState = useCallback((value: boolean) => {
    isListeningRef.current = value;
    setIsListening(value);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const stop = useCallback(() => {
    shouldBeListeningRef.current = false;
    const recognition = recognitionRef.current;
    if (!recognition) {
      setListeningState(false);
      return;
    }
    try {
      recognition.stop();
    } catch {
      // Ignore stop errors (e.g. already stopped).
      setListeningState(false);
    }
  }, [setListeningState]);

  const start = useCallback(() => {
    if (!RecognitionCtor) {
      const message = 'Voice input is not supported in this browser. Try Chrome or Edge.';
      setError(message);
      onErrorRef.current?.(message);
      return;
    }

    // If already listening, stop first to avoid duplicate sessions.
    if (isListeningRef.current) {
      stop();
      return;
    }

    setError(null);

    // Create a fresh instance for each session to avoid stale event/state issues.
    const recognition = new RecognitionCtor();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListeningState(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const parts: string[] = [];
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result?.isFinal) {
          const transcript = result[0]?.transcript?.trim();
          if (transcript) parts.push(transcript);
        }
      }
      const combined = parts.join(' ').trim();
      if (combined) {
        onTranscriptRef.current(combined);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      // "aborted" is expected when we stop manually.
      if (event.error === 'aborted' && !shouldBeListeningRef.current) {
        return;
      }
      // "no-speech" is common; report it but don't leave a broken session running.
      const message = getErrorMessage(event.error);
      setError(message);
      onErrorRef.current?.(message);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed' || event.error === 'audio-capture') {
        shouldBeListeningRef.current = false;
      }
    };

    recognition.onend = () => {
      setListeningState(false);
      recognitionRef.current = null;
      // We intentionally do not auto-restart. The user controls start/stop.
      shouldBeListeningRef.current = false;
    };

    recognitionRef.current = recognition;
    shouldBeListeningRef.current = true;

    try {
      recognition.start();
    } catch {
      shouldBeListeningRef.current = false;
      recognitionRef.current = null;
      setListeningState(false);
      const message = 'Could not start voice input. Please check microphone permissions and try again.';
      setError(message);
      onErrorRef.current?.(message);
    }
  }, [RecognitionCtor, language, setListeningState, stop]);

  useEffect(() => {
    return () => {
      shouldBeListeningRef.current = false;
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        recognition.onstart = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        try {
          recognition.abort();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    start,
    stop,
    error,
    clearError,
  };
}
