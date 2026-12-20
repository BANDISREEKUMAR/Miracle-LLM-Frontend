import { useState } from 'react';
import { Copy, Check, RotateCcw, AlertCircle, UserRound, Volume2, Square } from 'lucide-react';
import { formatTime } from '@/utils/format';
import type { ChatMessage } from '@/types/chat.types';
import { MarkdownContent } from '@/components/chat/MarkdownContent';
import { ModelBadge } from '@/components/chat/ModelBadge';

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: (message: ChatMessage) => void;
  isSpeaking?: boolean;
  canSpeak?: boolean;
  onSpeak?: (message: ChatMessage) => void;
  onStopSpeaking?: () => void;
}

export function MessageBubble({
  message,
  onRetry,
  isSpeaking = false,
  canSpeak = false,
  onSpeak,
  onStopSpeaking,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isError = message.status === 'error';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = message.content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end gap-3">
        <div className="max-w-[min(85%,48rem)]">
          <div className="rounded-2xl rounded-br-md bg-primary px-4 py-3 text-[0.9375rem] leading-7 text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.16)]">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
          <div className="mt-1.5 flex justify-end px-1">
            <span className="text-[11px] text-muted-foreground">{formatTime(message.createdAt)}</span>
          </div>
        </div>
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-muted-foreground">
          <UserRound size={15} />
        </div>
      </div>
    );
  }

  // Assistant / error
  return (
    <div className="flex gap-3">
      <div className="mt-0.5 shrink-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
          <span className="sr-only">Miracle LLM</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2l1.9 4.6L18.5 8.5l-4.6 1.9L12 15l-1.9-4.6L5.5 8.5l4.6-1.9L12 2Z" fill="currentColor" opacity="0.9"/>
            <path d="M18.2 14.2l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9.9-2.2Z" fill="currentColor" opacity="0.6"/>
          </svg>
        </div>
      </div>

      <div className="min-w-0 max-w-[min(100%,52rem)] flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm font-medium text-foreground">Miracle LLM</span>
          <span className="text-[11px] text-muted-foreground">{formatTime(message.createdAt)}</span>
        </div>

        {message.taskType && message.modelUsed && !isError && (
          <div className="mb-3">
            <ModelBadge taskType={message.taskType} modelUsed={message.modelUsed} />
          </div>
        )}

        {isError ? (
          <div className="rounded-2xl border border-danger/25 bg-danger-soft/60 px-4 py-4">
            <div className="flex gap-3">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-danger" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">Couldn&apos;t generate a response</p>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  {message.errorMessage || message.content || 'Something went wrong. Please try again.'}
                </p>
                {message.errorCode && (
                  <p className="mt-2 text-[11px] font-mono text-muted-foreground/70">
                    Code: {message.errorCode}
                  </p>
                )}
                {onRetry && message.prompt && (
                  <button
                    type="button"
                    onClick={() => onRetry(message)}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    <RotateCcw size={13} />
                    Try again
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border/70 bg-surface/40 px-4 py-4 sm:px-5">
            <MarkdownContent content={message.content} />
          </div>
        )}

        {!isError && (
          <div className="mt-2 flex flex-wrap items-center gap-1 px-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              aria-label={copied ? 'Response copied' : 'Copy response'}
              title={copied ? 'Copied' : 'Copy response'}
            >
              {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy response'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (isSpeaking) {
                  onStopSpeaking?.();
                } else {
                  onSpeak?.(message);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-60"
              aria-label={isSpeaking ? 'Stop speaking' : 'Read response aloud'}
              aria-pressed={isSpeaking}
              title={
                !canSpeak
                  ? 'Text-to-speech is not supported in this browser'
                  : isSpeaking
                    ? 'Stop speaking'
                    : 'Read response'
              }
            >
              {isSpeaking ? <Square size={12} fill="currentColor" className="text-primary" /> : <Volume2 size={13} />}
              {isSpeaking ? 'Stop' : 'Read aloud'}
            </button>

            {isSpeaking && (
              <span className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] text-primary" aria-live="polite">
                <span className="flex items-center gap-0.5" aria-hidden="true">
                  <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-primary/70" />
                  <span className="h-3.5 w-0.5 animate-pulse rounded-full bg-primary/70 [animation-delay:120ms]" />
                  <span className="h-2 w-0.5 animate-pulse rounded-full bg-primary/70 [animation-delay:240ms]" />
                </span>
                Speaking...
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}






