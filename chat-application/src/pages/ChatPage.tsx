import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Sidebar } from '@/components/chat/Sidebar';
import { WelcomeScreen } from '@/components/chat/WelcomeScreen';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ShareConversationDialog } from '@/components/chat/ShareConversationDialog';
import { chatService } from '@/services/chatService';
import { getChatErrorMessage, getErrorMessage } from '@/utils/errors';
import { createId } from '@/utils/format';
import { getModelDisplay } from '@/utils/model';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { ApiRequestError } from '@/types/api.types';
import type { ChatConversation, ChatMessage, ChatMessageExchange, ModelPreference, ShareLinkResponse } from '@/types/chat.types';
import type { DocumentAttachment } from '@/types/document.types';
import { MAX_DOCUMENT_COUNT, MAX_DOCUMENT_SIZE_BYTES } from '@/types/document.types';
import { createLocalDocumentAttachment, isDuplicateAttachment, validateDocumentFile } from '@/utils/documents';
import { isGoogleDrivePickerConfigured, openGoogleDrivePicker } from '@/services/googleDrivePicker';

function mapExchangeToMessages(exchange: ChatMessageExchange): ChatMessage[] {
  const createdAt = exchange.createdAt;
  const userMessage: ChatMessage = {
    id: `ex-${exchange.id}-q`,
    role: 'user',
    content: exchange.question,
    createdAt,
    status: 'ready',
  };

  const display = getModelDisplay(exchange.taskType, exchange.modelUsed);
  const assistantMessage: ChatMessage = {
    id: `ex-${exchange.id}-a`,
    role: 'assistant',
    content: exchange.answer,
    createdAt,
    status: 'ready',
    taskType: exchange.taskType,
    modelUsed: exchange.modelUsed,
    isFallback: display.isFallback,
  };

  return [userMessage, assistantMessage];
}

export function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [modelPreference, setModelPreference] = useState<ModelPreference>('AUTO');
  const [attachments, setAttachments] = useState<DocumentAttachment[]>([]);
  const [isDrivePickerBusy, setIsDrivePickerBusy] = useState(false);

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [conversationsError, setConversationsError] = useState<string | null>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  const [conversationToDelete, setConversationToDelete] = useState<ChatConversation | null>(null);
  const [isDeletingConversation, setIsDeletingConversation] = useState(false);
  const [conversationToShare, setConversationToShare] = useState<ChatConversation | null>(null);
  const [shareLinksByConversationId, setShareLinksByConversationId] = useState<Record<number, ShareLinkResponse>>({});
  const [isGeneratingShareLink, setIsGeneratingShareLink] = useState(false);
  const [isRevokingShareLink, setIsRevokingShareLink] = useState(false);
  const [shareLinkToRevoke, setShareLinkToRevoke] = useState<ChatConversation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeConversationIdRef = useRef<number | null>(null);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const {
    isSupported: isSpeechSynthesisSupported,
    isSpeaking,
    speakingId,
    speak: speakText,
    stop: stopSpeaking,
  } = useSpeechSynthesis('en-IN');

  const handleSpeakMessage = (message: ChatMessage) => {
    if (!isSpeechSynthesisSupported) {
      toast.error('Text-to-speech is not supported in this browser.');
      return;
    }
    if (speakingId === message.id && isSpeaking) {
      stopSpeaking();
      return;
    }
    const text = message.content?.trim();
    if (!text) {
      toast.error('There is no response text to read.');
      return;
    }
    speakText(message.id, text);
  };

  const hasMessages = messages.length > 0;

  const loadConversations = useCallback(async () => {
    setIsLoadingConversations(true);
    setConversationsError(null);
    try {
      const data = await chatService.getConversations();
      setConversations(data);
    } catch (error) {
      const message = getErrorMessage(error, 'Could not load conversations.');
      setConversationsError(message);
    } finally {
      setIsLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    // Scroll to bottom when messages change or loading starts.
    const id = window.requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
    return () => window.cancelAnimationFrame(id);
  }, [messages, isLoading, isLoadingMessages]);

  const loadConversationMessages = useCallback(async (conversationId: number) => {
    setIsLoadingMessages(true);
    setMessagesError(null);
    try {
      const exchanges = await chatService.getMessages(conversationId);
      // Only apply if this conversation is still active.
      if (activeConversationIdRef.current !== conversationId) return;
      const mapped = exchanges.flatMap(mapExchangeToMessages);
      setMessages(mapped);
    } catch (error) {
      if (activeConversationIdRef.current !== conversationId) return;
      const message = getErrorMessage(error, 'Could not load this conversation.');
      setMessagesError(message);
      setMessages([]);
    } finally {
      if (activeConversationIdRef.current === conversationId) {
        setIsLoadingMessages(false);
      }
    }
  }, []);

  const handleSelectConversation = (conversationId: number) => {
    if (isLoading || conversationId === activeConversationId) {
      setMobileSidebarOpen(false);
      return;
    }
    stopSpeaking();
    setActiveConversationId(conversationId);
    activeConversationIdRef.current = conversationId;
    setMessages([]);
    setInput('');
    setAttachments([]);
    setMessagesError(null);
    setMobileSidebarOpen(false);
    void loadConversationMessages(conversationId);
  };

  const handleFilesSelect = (files: File[]) => {
    setAttachments((prev) => {
      const next = [...prev];
      let addedCount = 0;

      for (const file of files) {
        const validationError = validateDocumentFile(file);
        if (validationError) {
          toast.error(validationError);
          continue;
        }

        const duplicate = isDuplicateAttachment(next, {
          source: 'local',
          name: file.name,
          size: file.size,
          lastModified: file.lastModified,
        });
        if (duplicate) {
          toast.error(`"${file.name}" is already selected.`);
          continue;
        }

        if (next.length >= MAX_DOCUMENT_COUNT) {
          toast.error(`You can attach up to ${MAX_DOCUMENT_COUNT} documents per message.`);
          break;
        }

        next.push(createLocalDocumentAttachment(file));
        addedCount += 1;
      }

      if (addedCount === 0) return prev;
      return next;
    });
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddFromGoogleDrive = async () => {
    if (isDrivePickerBusy || isLoading) return;

    if (!isGoogleDrivePickerConfigured()) {
      toast.error('Google Drive is not configured. Add VITE_GOOGLE_CLIENT_ID, VITE_GOOGLE_API_KEY, and VITE_GOOGLE_APP_ID to enable Drive selection.');
      return;
    }

    setIsDrivePickerBusy(true);
    try {
      const picked = await openGoogleDrivePicker();
      if (picked.length === 0) return;

      setAttachments((prev) => {
        const next = [...prev];
        let addedCount = 0;

        for (const item of picked) {
          const ext = item.extension.toLowerCase();
          const supported = ['.pdf', '.docx', '.xlsx', '.json'].includes(ext);
          if (!supported) {
            toast.error(`"${item.name}" is not a supported file type.`);
            continue;
          }
          if (typeof item.size === 'number' && item.size > MAX_DOCUMENT_SIZE_BYTES) {
            toast.error(`"${item.name}" is too large. Maximum size is 10 MB.`);
            continue;
          }
          if (isDuplicateAttachment(next, { source: 'google-drive', driveFileId: item.driveFileId })) {
            toast.error(`"${item.name}" is already selected.`);
            continue;
          }
          if (next.length >= MAX_DOCUMENT_COUNT) {
            toast.error(`You can attach up to ${MAX_DOCUMENT_COUNT} documents per message.`);
            break;
          }
          next.push(item);
          addedCount += 1;
        }

        return addedCount > 0 ? next : prev;
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not open Google Drive picker.';
      toast.error(message);
    } finally {
      setIsDrivePickerBusy(false);
    }
  };

  const requestAnswer = async (params: {
    prompt: string;
    preference: ModelPreference;
    conversationId: number | null;
    files?: File[];
  }) => {
    const { prompt, preference, conversationId, files } = params;
    setIsLoading(true);
    try {
      const response = files && files.length > 0
        ? await chatService.analyzeDocument({ files, question: prompt, modelPreference: preference, conversationId })
        : await chatService.ask(prompt, preference, conversationId);
      const display = getModelDisplay(response.taskType, response.modelUsed);

      const assistantMessage: ChatMessage = {
        id: createId(),
        role: 'assistant',
        content: response.answer,
        createdAt: new Date().toISOString(),
        status: 'ready',
        taskType: response.taskType,
        modelUsed: response.modelUsed,
        isFallback: display.isFallback,
      };

      // If user switched conversations while waiting, don't mix messages.
      if (activeConversationIdRef.current !== conversationId && !(conversationId === null && activeConversationIdRef.current === response.conversationId)) {
        // Still update conversation list; message belongs to the conversation we asked for.
        void loadConversations();
        return;
      }

      setMessages((prev) => [...prev, assistantMessage]);

      // For a new conversation, persist returned conversationId in state.
      if (conversationId === null) {
        setActiveConversationId(response.conversationId);
        activeConversationIdRef.current = response.conversationId;
      }

      // Refresh conversation list so sidebar shows the new/updated conversation.
      void loadConversations();
    } catch (error) {
      const friendly = getChatErrorMessage(error);
      const code = error instanceof ApiRequestError ? error.code : undefined;

      const errorMessage: ChatMessage = {
        id: createId(),
        role: 'assistant',
        content: friendly,
        createdAt: new Date().toISOString(),
        status: 'error',
        errorMessage: files && files.length > 0 ? `${friendly} Please re-attach the document(s) and try again.` : friendly,
        errorCode: code,
        // Only allow one-click retry for normal text messages (document retries require re-attaching the files).
        prompt: files && files.length > 0 ? undefined : prompt,
        modelPreference: preference,
      };

      if (activeConversationIdRef.current === conversationId) {
        setMessages((prev) => [...prev, errorMessage]);
      }
      toast.error(friendly);
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async (raw: string) => {
    const message = raw.trim();
    if (!message || isLoading || isLoadingMessages) return;
    if (message.length > 10000) {
      toast.error('Message is too long. Please keep it under 10,000 characters.');
      return;
    }

    const driveAttachments = attachments.filter((a) => a.source === 'google-drive');
    if (driveAttachments.length > 0) {
      toast.error('Google Drive documents are selected, but the backend Drive analysis endpoint is not configured yet. Remove Drive files or use local upload for now.');
      return;
    }

    const localFiles = attachments.filter((a) => a.source === 'local').map((a) => a.file);
    for (const file of localFiles) {
      const validationError = validateDocumentFile(file);
      if (validationError) {
        toast.error(validationError);
        return;
      }
    }

    const attachmentLabel =
      localFiles.length > 0
        ? `\n\n[Attached documents: ${localFiles.map((f) => f.name).join(', ')}]`
        : '';

    const userMessage: ChatMessage = {
      id: createId(),
      role: 'user',
      content: `${message}${attachmentLabel}`,
      createdAt: new Date().toISOString(),
      status: 'ready',
    };

    const conversationId = activeConversationId;
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setMessagesError(null);
    if (localFiles.length > 0) {
      setAttachments([]);
    }
    await requestAnswer({ prompt: message, preference: modelPreference, conversationId, files: localFiles });
  };

  const handleSend = () => {
    void sendMessage(input);
  };

  const handleSuggestionSelect = (prompt: string) => {
    void sendMessage(prompt);
  };

  const handleRetry = (message: ChatMessage) => {
    if (!message.prompt || isLoading) return;
    const prompt = message.prompt;
    const preference = message.modelPreference ?? modelPreference;
    // Remove the failed error message, then retry the same prompt without adding a duplicate user message.
    setMessages((prev) => prev.filter((m) => m.id !== message.id));
    void requestAnswer({ prompt, preference, conversationId: activeConversationId });
  };

  const handleDeleteConversation = async () => {
    if (!conversationToDelete || isDeletingConversation) return;
    const target = conversationToDelete;
    setIsDeletingConversation(true);
    try {
      await chatService.deleteConversation(target.id);
      setConversations((prev) => prev.filter((c) => c.id !== target.id));
      setShareLinksByConversationId((prev) => {
        if (!(target.id in prev)) return prev;
        const next = { ...prev };
        delete next[target.id];
        return next;
      });

      if (activeConversationIdRef.current === target.id) {
        stopSpeaking();
        setActiveConversationId(null);
        activeConversationIdRef.current = null;
        setMessages([]);
        setInput('');
        setAttachments([]);
        setMessagesError(null);
      }

      setConversationToDelete(null);
      toast.success('Conversation deleted.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete the conversation.'));
    } finally {
      setIsDeletingConversation(false);
    }
  };

  const handleGenerateShareLink = async (expirationDays?: number) => {
    if (!conversationToShare || isGeneratingShareLink) return;
    const target = conversationToShare;
    setIsGeneratingShareLink(true);
    try {
      const response = await chatService.createShareLink(target.id, { expirationDays: expirationDays ?? null });
      setShareLinksByConversationId((prev) => ({ ...prev, [target.id]: response }));
      toast.success('Share link generated.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not generate a share link.'));
    } finally {
      setIsGeneratingShareLink(false);
    }
  };

  const handleRevokeShareLink = async () => {
    if (!shareLinkToRevoke || isRevokingShareLink) return;
    const target = shareLinkToRevoke;
    setIsRevokingShareLink(true);
    try {
      await chatService.revokeShareLink(target.id);
      setShareLinksByConversationId((prev) => {
        if (!(target.id in prev)) return prev;
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
      setShareLinkToRevoke(null);
      toast.success('Share link revoked.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not revoke the share link.'));
    } finally {
      setIsRevokingShareLink(false);
    }
  };

  const handleNewChat = () => {
    if (isLoading) return;
    stopSpeaking();
    setActiveConversationId(null);
    activeConversationIdRef.current = null;
    setMessages([]);
    setInput('');
    setAttachments([]);
    setMessagesError(null);
    setMobileSidebarOpen(false);
  };

  const activeTitle = activeConversationId
    ? conversations.find((c) => c.id === activeConversationId)?.title || 'Conversation'
    : 'New chat';

  return (
    <div className="fixed inset-0 flex min-h-0 overflow-hidden bg-background text-foreground">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((v) => !v)}
        onNewChat={handleNewChat}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
        hasMessages={hasMessages}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        isLoadingConversations={isLoadingConversations}
        conversationsError={conversationsError}
        onRetryLoadConversations={() => void loadConversations()}
        isBusy={isLoading}
        onShareConversation={(conversation) => setConversationToShare(conversation)}
        onDeleteConversation={(conversation) => setConversationToDelete(conversation)}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] md:hidden"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="hidden h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary sm:flex">
                <Sparkles size={14} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {activeConversationId ? activeTitle : 'AI Workspace'}
                </p>
                <p className="hidden text-[11px] text-muted-foreground sm:block">
                  {activeConversationId ? 'Saved conversation' : 'Automatic Gemini model routing'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(hasMessages || activeConversationId) && (
              <button
                type="button"
                onClick={handleNewChat}
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-50"
              >
                <span className="sm:hidden">New</span>
                <span className="hidden sm:inline">New chat</span>
              </button>
            )}
            <div className="hidden items-center gap-2 rounded-full border border-border bg-surface/50 px-3 py-1.5 sm:flex">
              <span className={isLoading || isLoadingMessages ? 'h-1.5 w-1.5 rounded-full bg-warning animate-pulse' : 'h-1.5 w-1.5 rounded-full bg-success'} />
              <span className="text-[11px] text-muted-foreground">{isLoading ? 'Generating' : isLoadingMessages ? 'Loading' : 'Ready'}</span>
            </div>
          </div>
        </header>

        {/* Messages / Welcome */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {isLoadingMessages ? (
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground" />
                Loading conversation...
              </div>
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="rounded-2xl border border-border/60 bg-surface/30 px-4 py-4">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                    <div className="mt-3 h-3 w-full animate-pulse rounded bg-muted/80" />
                    <div className="mt-2 h-3 w-5/6 animate-pulse rounded bg-muted/70" />
                  </div>
                ))}
              </div>
            </div>
          ) : messagesError ? (
            <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
              <div className="rounded-2xl border border-danger/20 bg-danger-soft/40 px-6 py-6">
                <p className="text-sm font-medium text-foreground">Couldn&apos;t load this conversation</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{messagesError}</p>
                <button
                  type="button"
                  onClick={() => activeConversationId && void loadConversationMessages(activeConversationId)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  Try again
                </button>
              </div>
            </div>
          ) : !hasMessages ? (
            <div className="flex min-h-full flex-col">
              <WelcomeScreen onSuggestionSelect={handleSuggestionSelect} disabled={isLoading} />
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onRetry={handleRetry}
                  isSpeaking={speakingId === message.id && isSpeaking}
                  canSpeak={isSpeechSynthesisSupported}
                  onSpeak={handleSpeakMessage}
                  onStopSpeaking={stopSpeaking}
                />
              ))}
              {isLoading && <TypingIndicator />}
              <div ref={messagesEndRef} className="h-px" />
            </div>
          )}
          {!hasMessages && !isLoadingMessages && !messagesError && <div ref={messagesEndRef} />}
        </div>

        <ChatComposer
          value={input}
          onChange={setInput}
          onSend={handleSend}
          isLoading={isLoading}
          disabled={isLoadingMessages}
          modelPreference={modelPreference}
          onModelPreferenceChange={setModelPreference}
          attachments={attachments}
          onFilesSelect={handleFilesSelect}
          onRemoveAttachment={handleRemoveAttachment}
          onAddFromGoogleDrive={handleAddFromGoogleDrive}
          isDrivePickerBusy={isDrivePickerBusy}
        />
      </div>

      <ShareConversationDialog
        key={conversationToShare?.id ?? 'share-dialog'}
        open={Boolean(conversationToShare)}
        conversation={conversationToShare}
        shareLink={conversationToShare ? shareLinksByConversationId[conversationToShare.id] ?? null : null}
        isGenerating={isGeneratingShareLink}
        isRevoking={isRevokingShareLink}
        onClose={() => {
          if (isGeneratingShareLink || isRevokingShareLink) return;
          setConversationToShare(null);
        }}
        onGenerate={(expirationDays) => void handleGenerateShareLink(expirationDays)}
        onRevoke={() => {
          if (conversationToShare) setShareLinkToRevoke(conversationToShare);
        }}
      />

      <ConfirmDialog
        open={Boolean(shareLinkToRevoke)}
        title="Revoke share link?"
        description="The existing public link will stop working immediately. You can generate a new link after revoking this one."
        confirmLabel="Revoke link"
        cancelLabel="Cancel"
        tone="danger"
        isConfirming={isRevokingShareLink}
        onClose={() => {
          if (!isRevokingShareLink) setShareLinkToRevoke(null);
        }}
        onConfirm={() => void handleRevokeShareLink()}
      />

      <ConfirmDialog
        open={Boolean(conversationToDelete)}
        title="Delete conversation?"
        description="Are you sure you want to delete this conversation? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        tone="danger"
        isConfirming={isDeletingConversation}
        onClose={() => {
          if (!isDeletingConversation) setConversationToDelete(null);
        }}
        onConfirm={() => void handleDeleteConversation()}
      />
    </div>
  );
}
















