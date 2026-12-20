import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  LogOut,
  Moon,
  Sun,
  X,
  UserRound,
  Mail,
  Shield,
  MessageSquare,
  RefreshCw,
  MoreHorizontal,
  Share2,
  Trash2,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { Logo } from '@/components/common/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { getInitials, formatConversationDate } from '@/utils/format';
import { Spinner } from '@/components/common/Spinner';
import type { ChatConversation } from '@/types/chat.types';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  onNewChat: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  hasMessages: boolean;
  conversations: ChatConversation[];
  activeConversationId: number | null;
  onSelectConversation: (id: number) => void;
  isLoadingConversations: boolean;
  conversationsError: string | null;
  onRetryLoadConversations: () => void;
  isBusy?: boolean;
  onShareConversation?: (conversation: ChatConversation) => void;
  onDeleteConversation?: (conversation: ChatConversation) => void;
}

export function Sidebar({
  collapsed,
  onToggle,
  onNewChat,
  mobileOpen,
  onMobileClose,
  conversations,
  activeConversationId,
  onSelectConversation,
  isLoadingConversations,
  conversationsError,
  onRetryLoadConversations,
  isBusy = false,
  onShareConversation,
  onDeleteConversation,
}: SidebarProps) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [openMenuConversationId, setOpenMenuConversationId] = useState<number | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ top: number; right: number } | null>(null);

  const closeConversationMenu = () => {
    setOpenMenuConversationId(null);
    setMenuAnchor(null);
  };

  useEffect(() => {
    if (openMenuConversationId === null) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest(`[data-conversation-menu="${openMenuConversationId}"]`)) {
        return;
      }
      closeConversationMenu();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeConversationMenu();
    };
    const handleWindowChange = () => closeConversationMenu();
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleWindowChange);
    window.addEventListener('scroll', handleWindowChange, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleWindowChange);
      window.removeEventListener('scroll', handleWindowChange, true);
    };
  }, [openMenuConversationId]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const name = user?.fullName || 'User';
  const email = user?.email || '';
  const role = user?.role || 'USER';

  const sortedConversations = [...conversations].sort((a, b) => {
    const ta = new Date(a.updatedAt).getTime();
    const tb = new Date(b.updatedAt).getTime();
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });

  const handleNewChat = () => {
    closeConversationMenu();
    onNewChat();
    onMobileClose();
  };

  const handleSelect = (id: number) => {
    closeConversationMenu();
    onSelectConversation(id);
    onMobileClose();
  };

  const ConversationList = ({ showLabels }: { showLabels: boolean }) => {
    if (!showLabels) {
      return (
        <div className="flex flex-col items-center gap-2 px-2 py-2">
          {isLoadingConversations ? (
            <div className="py-2 text-muted-foreground" title="Loading conversations">
              <Spinner size={16} />
            </div>
          ) : sortedConversations.length === 0 ? (
            <div className="py-2 text-muted-foreground" title="No saved conversations">
              <MessageSquare size={18} />
            </div>
          ) : (
            sortedConversations.slice(0, 8).map((conv) => {
              const active = conv.id === activeConversationId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleSelect(conv.id)}
                  className={cn(
                    'inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                    active
                      ? 'bg-primary/12 text-primary'
                      : 'text-muted-foreground hover:bg-surface-hover hover:text-foreground',
                  )}
                  title={conv.title || 'Conversation'}
                  aria-label={`Open conversation: ${conv.title || 'Conversation'}`}
                  aria-current={active ? 'true' : undefined}
                >
                  <MessageSquare size={16} />
                </button>
              );
            })
          )}
        </div>
      );
    }

    return (
      <div className="flex min-h-0 flex-1 flex-col px-3 py-2">
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Conversations
          </p>
          {isLoadingConversations && <Spinner size={13} className="text-muted-foreground" />}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {conversationsError ? (
            <div className="rounded-xl border border-danger/20 bg-danger-soft/40 px-3 py-3">
              <p className="text-xs font-medium text-foreground">Couldn&apos;t load conversations</p>
              <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{conversationsError}</p>
              <button
                type="button"
                onClick={onRetryLoadConversations}
                className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                <RefreshCw size={12} />
                Retry
              </button>
            </div>
          ) : isLoadingConversations && sortedConversations.length === 0 ? (
            <div className="space-y-2 py-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-xl border border-border/60 bg-surface/30 px-3 py-3">
                  <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="mt-2 h-2.5 w-1/3 animate-pulse rounded bg-muted/80" />
                </div>
              ))}
            </div>
          ) : sortedConversations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-surface/30 px-4 py-4">
              <p className="text-xs font-medium text-foreground/85">No conversations yet</p>
              <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">
                Start a new chat and your conversations will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {sortedConversations.map((conv) => {
                const active = conv.id === activeConversationId;
                const menuOpen = openMenuConversationId === conv.id;
                return (
                  <div
                    key={conv.id}
                    className={cn(
                      'group relative flex w-full items-start gap-2 rounded-xl border px-3 py-2.5 transition-all duration-150',
                      active
                        ? 'border-primary/25 bg-primary/10'
                        : 'border-transparent hover:border-border hover:bg-surface-hover/70',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(conv.id)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded-lg"
                      aria-current={active ? 'true' : undefined}
                      title={conv.title || 'Conversation'}
                    >
                      <span className={cn('mt-0.5 shrink-0', active ? 'text-primary' : 'text-muted-foreground')}>
                        <MessageSquare size={15} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate pr-6 text-[13px] font-medium', active ? 'text-foreground' : 'text-foreground/90')}>
                          {conv.title?.trim() || 'New conversation'}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">
                          {formatConversationDate(conv.updatedAt || conv.createdAt)}
                        </span>
                      </span>
                    </button>

                    <div className="absolute right-2 top-2" data-conversation-menu={conv.id}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (openMenuConversationId === conv.id) {
                            closeConversationMenu();
                            return;
                          }
                          const rect = e.currentTarget.getBoundingClientRect();
                          const menuWidth = 160;
                          const right = Math.max(8, window.innerWidth - rect.right);
                          const maxRight = Math.max(8, window.innerWidth - menuWidth - 8);
                          setOpenMenuConversationId(conv.id);
                          setMenuAnchor({
                            top: Math.min(rect.bottom + 6, window.innerHeight - 96),
                            right: Math.min(right, maxRight),
                          });
                        }}
                        className={cn(
                          'inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                          menuOpen ? 'opacity-100 bg-surface-hover text-foreground' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100',
                        )}
                        aria-label={`Conversation actions for ${conv.title || 'conversation'}`}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        title="Conversation options"
                      >
                        <MoreHorizontal size={15} />
                      </button>

                      {menuOpen && menuAnchor && typeof document !== 'undefined' &&
                        createPortal(
                          <div
                            data-conversation-menu={conv.id}
                            className="fixed z-[70] w-40 rounded-xl border border-border bg-surface-elevated p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.28)]"
                            style={{ top: menuAnchor.top, right: menuAnchor.right }}
                            role="menu"
                            aria-label="Conversation actions"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={(e) => {
                                e.stopPropagation();
                                closeConversationMenu();
                                onShareConversation?.(conv);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                            >
                              <Share2 size={14} className="text-muted-foreground" />
                              Share
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={(e) => {
                                e.stopPropagation();
                                closeConversationMenu();
                                onDeleteConversation?.(conv);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-danger transition-colors hover:bg-danger-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                            >
                              <Trash2 size={14} />
                              Delete
                            </button>
                          </div>,
                          document.body,
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  const SidebarBody = ({ forceExpanded = false }: { forceExpanded?: boolean }) => {
    const showLabels = forceExpanded || !collapsed;
    return (
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className={cn('flex items-center gap-2 border-b border-border/70 px-4 py-4', !showLabels && 'justify-center px-2')}>
          <div className={cn('min-w-0 flex-1', !showLabels && 'hidden')}>
            <Logo size="sm" />
          </div>
          {!showLabels && (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6b83ff] to-[#8a7cff] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_8px_20px_rgba(107,131,255,0.25)]">
              <span className="text-xs font-bold">ML</span>
            </div>
          )}

          {!forceExpanded && (
            <button
              type="button"
              onClick={onToggle}
              className={cn(
                'hidden h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] md:inline-flex',
                collapsed && 'md:hidden',
              )}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose size={18} />
            </button>
          )}

          {forceExpanded && (
            <button
              type="button"
              onClick={onMobileClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] md:hidden"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Collapsed toggle (desktop) */}
        {!forceExpanded && collapsed && (
          <div className="hidden border-b border-border/70 px-2 py-3 md:flex md:justify-center">
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen size={18} />
            </button>
          </div>
        )}

        {/* New chat */}
        <div className={cn('px-3 py-4', !showLabels && 'px-2')}>
          <button
            type="button"
            onClick={handleNewChat}
            disabled={isBusy}
            className={cn(
              'group flex w-full items-center gap-3 rounded-xl border border-border bg-surface-elevated/60 px-3 py-2.5 text-sm font-medium text-foreground transition-all duration-200 hover:border-primary/30 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-60',
              !showLabels && 'justify-center px-0',
            )}
            title="New chat"
            aria-label="New chat"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary transition-colors group-hover:bg-primary/18">
              <Plus size={16} />
            </span>
            {showLabels && <span>New chat</span>}
          </button>
          {showLabels && (
            <p className="mt-2 px-1 text-[11px] leading-5 text-muted-foreground">
              Start a fresh conversation.
            </p>
          )}
        </div>

        <ConversationList showLabels={showLabels} />

        {/* Theme */}
        <div className={cn('border-t border-border/70 px-3 py-3', !showLabels && 'px-2')}>
          {showLabels ? (
            <div>
              <p className="mb-2 px-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Theme
              </p>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface/60 p-1">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={cn(
                    'inline-flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                    theme === 'light' ? 'bg-surface-elevated text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                  aria-pressed={theme === 'light'}
                >
                  <Sun size={14} />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={cn(
                    'inline-flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                    theme === 'dark' ? 'bg-surface-elevated text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                  aria-pressed={theme === 'dark'}
                >
                  <Moon size={14} />
                  Dark
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          )}
        </div>

        {/* User */}
        <div className={cn('border-t border-border/70 p-3', !showLabels && 'px-2')}>
          {showLabels ? (
            <div className="rounded-xl border border-border bg-surface/50 p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5f75e8] to-[#8a7cff] text-sm font-semibold text-white">
                  {getInitials(name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{email}</p>
                </div>
              </div>

              <div className="mt-3 space-y-1.5 border-t border-border-subtle pt-3">
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <UserRound size={12} className="shrink-0" />
                  <span className="truncate">{name}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <Mail size={12} className="shrink-0" />
                  <span className="truncate">{email}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <Shield size={12} className="shrink-0" />
                  <span className="truncate capitalize">{role.toLowerCase()}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-60"
              >
                {isLoggingOut ? <Spinner size={14} /> : <LogOut size={14} />}
                {isLoggingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#5f75e8] to-[#8a7cff] text-sm font-semibold text-white" title={name}>
                {getInitials(name)}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-60"
                aria-label="Sign out"
                title="Sign out"
              >
                {isLoggingOut ? <Spinner size={14} /> : <LogOut size={16} />}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden h-dvh min-h-0 shrink-0 border-r border-border/70 bg-surface transition-[width] duration-200 ease-out md:flex md:flex-col',
          collapsed ? 'md:w-[76px]' : 'md:w-[292px]',
        )}
      >
        <SidebarBody />
      </aside>

      {/* Mobile overlay */}
      <div className={cn('md:hidden', mobileOpen ? 'pointer-events-auto' : 'pointer-events-none')}>
        <div
          className={cn(
            'fixed inset-0 z-40 bg-black/45 transition-opacity duration-200',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => {
            closeConversationMenu();
            onMobileClose();
          }}
          aria-hidden="true"
        />
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-50 w-[min(86vw,320px)] border-r border-border/70 bg-surface shadow-2xl transition-transform duration-200 ease-out',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
          aria-label="Sidebar"
        >
          <SidebarBody forceExpanded />
        </aside>
      </div>
    </>
  );
}

