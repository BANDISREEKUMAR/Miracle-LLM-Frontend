import { useEffect, useRef, useState, type KeyboardEvent, type ChangeEvent } from 'react';
import { ArrowUp, ChevronDown, Check, Sparkles, Zap, Cpu, Brain, Paperclip, X, FileText, Mic, Square, FileSpreadsheet, FileJson2, HardDrive } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/utils/cn';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { formatFileSize, getDocumentLabel, getSupportedDocumentAccept } from '@/utils/documents';
import type { ModelPreference } from '@/types/chat.types';
import type { DocumentAttachment } from '@/types/document.types';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  isLoading: boolean;
  disabled?: boolean;
  maxLength?: number;
  modelPreference: ModelPreference;
  onModelPreferenceChange: (value: ModelPreference) => void;
  attachments?: DocumentAttachment[];
  onFilesSelect?: (files: File[]) => void;
  onRemoveAttachment?: (id: string) => void;
  onAddFromGoogleDrive?: () => void | Promise<void>;
  isDrivePickerBusy?: boolean;
}

interface ModelOption {
  value: ModelPreference;
  label: string;
  description: string;
  icon: typeof Sparkles;
}

const MODEL_OPTIONS: ModelOption[] = [
  {
    value: 'AUTO',
    label: 'Auto',
    description: 'Backend automatically selects the best model',
    icon: Sparkles,
  },
  {
    value: 'GEMINI_3_5_FLASH_LITE',
    label: 'Gemini 3.5 Flash Lite',
    description: 'Fast responses',
    icon: Zap,
  },
  {
    value: 'GEMINI_3_8_FLASH',
    label: 'Gemini 3.8 Flash',
    description: 'General-purpose and coding',
    icon: Cpu,
  },
  {
    value: 'GEMINI_4_HYDROGEN',
    label: 'Gemini 4 Hydrogen',
    description: 'Complex reasoning',
    icon: Brain,
  },
];

function getModelOption(value: ModelPreference): ModelOption {
  return MODEL_OPTIONS.find((o) => o.value === value) ?? MODEL_OPTIONS[0];
}

function getAttachmentIcon(extension: string) {
  switch (extension.toLowerCase()) {
    case '.xlsx':
      return FileSpreadsheet;
    case '.json':
      return FileJson2;
    default:
      return FileText;
  }
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  isLoading,
  disabled,
  maxLength = 10000,
  modelPreference,
  onModelPreferenceChange,
  attachments = [],
  onFilesSelect,
  onRemoveAttachment,
  onAddFromGoogleDrive,
  isDrivePickerBusy = false,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const handleVoiceTranscript = (transcript: string) => {
    const trimmed = transcript.trim();
    if (!trimmed) return;
    const current = valueRef.current;
    const separator = current && !/\s$/.test(current) ? ' ' : '';
    const next = `${current}${separator}${trimmed}`;
    onChange(next.slice(0, maxLength));
  };

  const handleVoiceError = (message: string) => {
    toast.error(message);
  };

  const {
    isSupported: isSpeechRecognitionSupported,
    isListening,
    start: startListening,
    stop: stopListening,
  } = useSpeechRecognition({
    language: 'en-IN',
    onTranscript: handleVoiceTranscript,
    onError: handleVoiceError,
  });

  const handleMicToggle = () => {
    if (disabled) return;
    if (!isSpeechRecognitionSupported) {
      toast.error('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const selected = getModelOption(modelPreference);
  const SelectedIcon = selected.icon;

  const resize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    const next = Math.min(el.scrollHeight, 220);
    el.style.height = `${Math.max(next, 52)}px`;
  };

  useEffect(() => {
    resize();
  }, [value]);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && !disabled && value.trim()) {
        onSend();
      }
    }
  };

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0 && onFilesSelect) {
      onFilesSelect(files);
    }
    // Reset so selecting the same file again triggers change.
    e.target.value = '';
  };

  const canSend = value.trim().length > 0 && !isLoading && !disabled;
  const charCount = value.length;
  const nearLimit = charCount > maxLength * 0.9;

  return (
    <div className="shrink-0 border-t border-border/70 bg-background/80 px-4 pb-4 pt-3 backdrop-blur-md sm:px-6 sm:pb-5">
      <div className="mx-auto w-full max-w-4xl">
        <div
          className={cn(
            'rounded-2xl border bg-surface/80 shadow-[0_1px_2px_rgba(0,0,0,0.1),0_8px_24px_rgba(0,0,0,0.12)] transition-all duration-200',
            'focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-[var(--ring)]',
            disabled ? 'border-border/60 opacity-80' : 'border-border',
          )}
        >
          {attachments.length > 0 && (
            <div className="px-3 pt-3 sm:px-4">
              <div className="flex flex-wrap gap-2">
                {attachments.map((attachment) => {
                  const Icon = attachment.source === 'google-drive' ? HardDrive : getAttachmentIcon(attachment.extension);
                  const label = attachment.source === 'google-drive'
                    ? `Google Drive • ${getDocumentLabel(attachment.extension)}`
                    : getDocumentLabel(attachment.extension);
                  return (
                    <div
                      key={attachment.id}
                      className="inline-flex max-w-full items-center gap-2 rounded-lg border border-primary/20 bg-primary/8 px-2.5 py-2 text-xs text-foreground"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/12 text-primary">
                        <Icon size={14} />
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[220px] truncate font-medium sm:max-w-[280px]">{attachment.name}</span>
                        <span className="block text-[10px] text-muted-foreground">
                          {label} • {formatFileSize(attachment.size)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveAttachment?.(attachment.id)}
                        disabled={isLoading || disabled}
                        className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-50"
                        aria-label={`Remove ${attachment.name}`}
                        title="Remove file"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-end gap-2 p-2 sm:p-3">
            <textarea
              ref={textareaRef}
              value={value}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder={attachments.length > 0 ? 'Ask a question about the attached documents...' : 'Ask anything...'}
              rows={1}
              maxLength={maxLength}
              disabled={disabled}
              aria-label="Message"
              className="max-h-[220px] min-h-[52px] flex-1 resize-none bg-transparent px-2 py-3 text-[0.9375rem] leading-6 text-foreground placeholder:text-muted-foreground/70 outline-none disabled:cursor-not-allowed"
            />
            <div className="flex items-center gap-1.5 pb-1 pr-1">
              <button
                type="button"
                onClick={handleMicToggle}
                disabled={disabled}
                className={cn(
                  'relative inline-flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                  isListening
                    ? 'bg-danger/12 text-danger ring-1 ring-danger/30 hover:bg-danger/18'
                    : 'border border-border bg-muted/40 text-muted-foreground hover:bg-surface-hover hover:text-foreground',
                  disabled && 'cursor-not-allowed opacity-60',
                )}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                aria-pressed={isListening}
                title={
                  !isSpeechRecognitionSupported
                    ? 'Voice input is not supported in this browser'
                    : isListening
                      ? 'Stop recording'
                      : 'Start voice input'
                }
              >
                {isListening ? <Square size={15} fill="currentColor" /> : <Mic size={18} />}
                {isListening && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger/60" />
                    <span className="relative inline-flex h-3 w-3 rounded-full bg-danger" />
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                  canSend
                    ? 'bg-primary text-primary-foreground shadow-[0_4px_14px_rgba(107,131,255,0.35)] hover:bg-primary-hover'
                    : 'bg-muted text-muted-foreground/60 cursor-not-allowed',
                )}
                aria-label={isLoading ? 'Generating response' : 'Send message'}
                title={isLoading ? 'Generating response...' : 'Send message'}
              >
                {isLoading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground" />
                ) : (
                  <ArrowUp size={18} strokeWidth={2.2} />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/80 px-3 py-2 sm:px-4 sm:py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={getSupportedDocumentAccept()}
                className="hidden"
                onChange={handleFileChange}
                aria-label="Attach documents"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading || disabled}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                  attachments.length > 0
                    ? 'border-primary/25 bg-primary/10 text-primary'
                    : 'border-border bg-muted/40 text-muted-foreground hover:bg-surface-hover hover:text-foreground',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                )}
                aria-label="Attach documents"
                title="Attach PDF, DOCX, XLSX, or JSON files"
              >
                <Paperclip size={13} />
                <span className="hidden sm:inline">{attachments.length > 0 ? 'Add files' : 'Attach files'}</span>
              </button>

              <button
                type="button"
                onClick={() => void onAddFromGoogleDrive?.()}
                disabled={isLoading || disabled || isDrivePickerBusy}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Add from Google Drive"
                title="Add from Google Drive"
              >
                <HardDrive size={13} />
                <span className="hidden sm:inline">{isDrivePickerBusy ? 'Connecting...' : 'Google Drive'}</span>
              </button>

              {/* Model selector */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  disabled={isLoading || disabled}
                  className={cn(
                    'inline-flex h-8 items-center gap-2 rounded-lg border px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                    'border-border bg-muted/40 text-muted-foreground hover:bg-surface-hover hover:text-foreground',
                    'disabled:cursor-not-allowed disabled:opacity-60',
                  )}
                  aria-haspopup="listbox"
                  aria-expanded={menuOpen}
                  aria-label="Select AI model"
                  title="Select AI model"
                >
                  <SelectedIcon size={13} className="shrink-0 text-primary" />
                  <span className="max-w-[140px] truncate sm:max-w-none">{selected.label}</span>
                  <ChevronDown size={13} className={cn('shrink-0 transition-transform', menuOpen && 'rotate-180')} />
                </button>

                {menuOpen && (
                  <div
                    className="absolute bottom-[calc(100%+8px)] left-0 z-30 w-[min(20rem,calc(100vw-3rem))] rounded-xl border border-border bg-surface-elevated p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.28)]"
                    role="listbox"
                    aria-label="Model preference"
                  >
                    <div className="px-2 py-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Model</p>
                    </div>
                    {MODEL_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const isSelected = option.value === modelPreference;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            onModelPreferenceChange(option.value);
                            setMenuOpen(false);
                          }}
                          className={cn(
                            'flex w-full items-start gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors',
                            isSelected ? 'bg-primary/10 text-foreground' : 'text-foreground hover:bg-surface-hover',
                          )}
                        >
                          <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border', isSelected ? 'border-primary/25 bg-primary/10 text-primary' : 'border-border bg-muted/40 text-muted-foreground')}>
                            <Icon size={14} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="text-[13px] font-medium">{option.label}</span>
                              {isSelected && <Check size={13} className="text-primary" />}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">
                              {option.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {isListening && (
                <span className="inline-flex items-center gap-2 rounded-full border border-danger/20 bg-danger-soft/60 px-2.5 py-1 text-[11px] font-medium text-danger" aria-live="polite">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-danger" />
                  Listening...
                </span>
              )}

              <p className="hidden text-[11px] text-muted-foreground lg:block">
                <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-sans text-[10px] text-muted-foreground">Enter</kbd>
                <span> send</span>
                <span className="mx-1.5 text-muted-foreground/40">·</span>
                <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-sans text-[10px] text-muted-foreground">Shift</kbd>
                <span>+</span>
                <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-sans text-[10px] text-muted-foreground">Enter</kbd>
                <span> new line</span>
              </p>
            </div>

            <p
              className={cn(
                'ml-auto text-[11px] tabular-nums transition-colors',
                nearLimit ? 'text-warning' : 'text-muted-foreground/70',
                charCount >= maxLength && 'text-danger',
              )}
              aria-live="polite"
            >
              {charCount.toLocaleString()}/{maxLength.toLocaleString()}
            </p>
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground/70">
          Miracle LLM can make mistakes. Review important information.
        </p>
      </div>
    </div>
  );
}





