import { useEffect, useMemo, useState } from 'react';
import { Copy, Check, Link2, X, Trash2, Globe } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/utils/cn';
import type { ChatConversation, ShareLinkResponse } from '@/types/chat.types';

type ExpirationValue = 'never' | '1' | '7' | '30';

interface ShareConversationDialogProps {
  open: boolean;
  conversation: ChatConversation | null;
  shareLink: ShareLinkResponse | null;
  isGenerating: boolean;
  isRevoking: boolean;
  onClose: () => void;
  onGenerate: (expirationDays?: number) => void;
  onRevoke: () => void;
}

const EXPIRATION_OPTIONS: Array<{ value: ExpirationValue; label: string }> = [
  { value: 'never', label: 'Never expires' },
  { value: '1', label: '1 day' },
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
];

function formatExpiry(expiresAt: string | null): string {
  if (!expiresAt) return 'Never expires';
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return 'Expires';
  return `Expires ${date.toLocaleString()}`;
}

export function ShareConversationDialog({
  open,
  conversation,
  shareLink,
  isGenerating,
  isRevoking,
  onClose,
  onGenerate,
  onRevoke,
}: ShareConversationDialogProps) {
  const [expiration, setExpiration] = useState<ExpirationValue>('7');
  const [copied, setCopied] = useState(false);
  const [copiedForUrl, setCopiedForUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isGenerating && !isRevoking) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, isGenerating, isRevoking, onClose]);

  const isCopied = copied && copiedForUrl === (shareLink?.shareUrl ?? null);

  const canClose = !isGenerating && !isRevoking;

  const expirationDays = useMemo(() => {
    if (expiration === 'never') return undefined;
    return Number(expiration);
  }, [expiration]);

  const handleCopy = async () => {
    if (!shareLink?.shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareLink.shareUrl);
      setCopied(true);
      setCopiedForUrl(shareLink.shareUrl);
      toast.success('Link copied to clipboard.');
      window.setTimeout(() => {
        setCopied(false);
        setCopiedForUrl(null);
      }, 1800);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = shareLink.shareUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!ok) throw new Error('copy failed');
        setCopied(true);
        setCopiedForUrl(shareLink.shareUrl);
        toast.success('Link copied to clipboard.');
        window.setTimeout(() => {
          setCopied(false);
          setCopiedForUrl(null);
        }, 1800);
      } catch {
        toast.error('Could not copy the link. Please copy it manually.');
      }
    }
  };

  if (!open || !conversation) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6" role="dialog" aria-modal="true" aria-label="Share conversation">
      <button
        type="button"
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        aria-label="Close dialog"
        onClick={() => canClose && onClose()}
      />
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-surface-elevated p-5 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Globe size={18} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Share conversation</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Anyone with the link can view a read-only copy of this conversation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => canClose && onClose()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-50"
            aria-label="Close"
            disabled={!canClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-border bg-surface/60 px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Conversation</p>
          <p className="mt-1 truncate text-sm font-medium text-foreground">{conversation.title?.trim() || 'New conversation'}</p>
        </div>

        <div className="mt-4">
          <label htmlFor="share-expiration" className="block text-sm font-medium text-foreground">
            Link expiration
          </label>
          <p className="mt-1 text-xs text-muted-foreground">Choose how long the public link should remain active.</p>
          <select
            id="share-expiration"
            value={expiration}
            onChange={(e) => setExpiration(e.target.value as ExpirationValue)}
            disabled={isGenerating || isRevoking}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary/40 focus:ring-2 focus:ring-[var(--ring)] disabled:opacity-60"
          >
            {EXPIRATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {shareLink ? (
          <div className="mt-4 rounded-xl border border-border bg-background/60 p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-foreground">Public link</p>
              <span className="text-[11px] text-muted-foreground">{formatExpiry(shareLink.expiresAt)}</span>
            </div>
            <div className="mt-2 flex gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                <Link2 size={14} className="shrink-0 text-muted-foreground" />
                <input
                  type="text"
                  readOnly
                  value={shareLink.shareUrl}
                  className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none"
                  aria-label="Share link URL"
                  onFocus={(e) => e.currentTarget.select()}
                />
              </div>
              <button
                type="button"
                onClick={() => void handleCopy()}
                disabled={isGenerating || isRevoking}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-60"
              >
                {isCopied ? <Check size={15} className="text-success" /> : <Copy size={15} />}
                {isCopied ? 'Copied' : 'Copy link'}
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
              The link opens a read-only shared view. Revoking it will make the previous URL inaccessible.
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-surface/40 px-4 py-4">
            <p className="text-sm font-medium text-foreground">No active link generated in this session</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Generate a link to share this conversation. You can revoke it later from this dialog.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            {shareLink && (
              <button
                type="button"
                onClick={onRevoke}
                disabled={isGenerating || isRevoking}
                className="inline-flex items-center gap-2 rounded-lg border border-danger/25 bg-danger-soft/40 px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-soft/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-60"
              >
                <Trash2 size={14} />
                {isRevoking ? 'Revoking...' : 'Revoke link'}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => canClose && onClose()}
              disabled={!canClose}
              className="inline-flex items-center justify-center rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-60"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setCopied(false);
                setCopiedForUrl(null);
                onGenerate(expirationDays);
              }}
              disabled={isGenerating || isRevoking}
              className={cn(
                'inline-flex items-center justify-center rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-60',
              )}
            >
              {isGenerating ? 'Generating...' : shareLink ? 'Generate new link' : 'Generate link'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
