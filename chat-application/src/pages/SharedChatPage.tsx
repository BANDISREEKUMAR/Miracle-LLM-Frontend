import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Clock, MessageSquareText } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { chatService } from '@/services/chatService';
import { getErrorMessage } from '@/utils/errors';
import { formatConversationDate } from '@/utils/format';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import type { ChatMessage, ChatMessageExchange, SharedConversationResponse } from '@/types/chat.types';

function mapExchangeToMessages(exchange: ChatMessageExchange): ChatMessage[] {
  const createdAt = exchange.createdAt;
  const userMessage: ChatMessage = {
    id: `shared-${exchange.id}-q`,
    role: 'user',
    content: exchange.question,
    createdAt,
    status: 'ready',
  };

  const assistantMessage: ChatMessage = {
    id: `shared-${exchange.id}-a`,
    role: 'assistant',
    content: exchange.answer,
    createdAt,
    status: 'ready',
    taskType: exchange.taskType,
    modelUsed: exchange.modelUsed,
  };

  return [userMessage, assistantMessage];
}

function formatDateTime(value: string | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString();
}

export function SharedChatPage() {
  const { token = '' } = useParams();
  const [data, setData] = useState<SharedConversationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const {
    isSupported: isSpeechSynthesisSupported,
    isSpeaking,
    speakingId,
    speak: speakText,
    stop: stopSpeaking,
  } = useSpeechSynthesis('en-IN');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!token.trim()) {
        setError('This share link is invalid.');
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const response = await chatService.getSharedConversation(token);
        if (cancelled) return;
        setData(response);
      } catch (err) {
        if (cancelled) return;
        const status = (err as { status?: number }).status;
        if (status === 404) {
          setError('This shared conversation link is invalid, expired, or has been revoked.');
        } else {
          setError(getErrorMessage(err, 'Could not load this shared conversation.'));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const messages = useMemo(() => {
    if (!data?.messages) return [];
    return data.messages.flatMap(mapExchangeToMessages);
  }, [data]);

  const handleSpeakMessage = (message: ChatMessage) => {
    if (!isSpeechSynthesisSupported) return;
    if (speakingId === message.id && isSpeaking) {
      stopSpeaking();
      return;
    }
    const text = message.content?.trim();
    if (!text) return;
    speakText(message.id, text);
  };

  const createdLabel = formatDateTime(data?.createdAt);
  const updatedLabel = formatDateTime(data?.updatedAt);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo size="sm" showText />
            <div className="hidden h-5 w-px bg-border sm:block" />
            <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
              <MessageSquareText size={15} className="text-primary" />
              <span>Shared conversation</span>
            </div>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <ArrowLeft size={15} />
            <span className="hidden sm:inline">Go to Miracle LLM</span>
            <span className="sm:hidden">Sign in</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {isLoading ? (
          <div className="rounded-2xl border border-border bg-surface/40 px-5 py-6">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground" />
              Loading shared conversation...
            </div>
            <div className="mt-6 space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl border border-border/60 bg-surface/30 px-4 py-4">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                  <div className="mt-3 h-3 w-full animate-pulse rounded bg-muted/80" />
                  <div className="mt-2 h-3 w-5/6 animate-pulse rounded bg-muted/70" />
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="mx-auto max-w-2xl rounded-2xl border border-danger/20 bg-danger-soft/40 px-6 py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
              <AlertCircle size={22} />
            </div>
            <h1 className="mt-4 text-lg font-semibold text-foreground">Shared conversation unavailable</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{error}</p>
            <Link
              to="/login"
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              Go to Miracle LLM
            </Link>
          </div>
        ) : data ? (
          <div>
            <div className="rounded-2xl border border-border bg-surface/50 px-5 py-5 sm:px-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Read-only shared conversation</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-foreground">{data.title?.trim() || 'Shared conversation'}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                {createdLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} />
                    Created {createdLabel}
                  </span>
                )}
                {updatedLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} />
                    Updated {formatConversationDate(data.updatedAt)}
                  </span>
                )}
                <span>{messages.length / 2} message{messages.length / 2 === 1 ? '' : 's'}</span>
              </div>
            </div>

            <div className="mt-6 space-y-8">
              {messages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-surface/30 px-5 py-8 text-center text-sm text-muted-foreground">
                  This shared conversation has no messages.
                </div>
              ) : (
                messages.map((message) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    isSpeaking={speakingId === message.id && isSpeaking}
                    canSpeak={isSpeechSynthesisSupported}
                    onSpeak={handleSpeakMessage}
                    onStopSpeaking={stopSpeaking}
                  />
                ))
              )}
            </div>

            <p className="mt-8 pb-4 text-center text-[11px] text-muted-foreground/70">
              This is a read-only shared view from Miracle LLM.
            </p>
          </div>
        ) : null}
      </main>
    </div>
  );
}
