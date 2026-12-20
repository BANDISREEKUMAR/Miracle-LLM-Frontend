export function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 2l1.9 4.6L18.5 8.5l-4.6 1.9L12 15l-1.9-4.6L5.5 8.5l4.6-1.9L12 2Z" fill="currentColor" opacity="0.9"/>
          <path d="M18.2 14.2l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9.9-2.2Z" fill="currentColor" opacity="0.6"/>
        </svg>
      </div>
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-3">
          <span className="text-sm font-medium text-foreground">Miracle LLM</span>
          <span className="text-[11px] text-muted-foreground">Thinking...</span>
        </div>
        <div className="inline-flex items-center gap-2 rounded-2xl border border-border/70 bg-surface/40 px-4 py-3">
          <span className="flex items-center gap-1.5" aria-label="Generating response">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/80 [animation-delay:0ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/80 [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/80 [animation-delay:300ms]" />
          </span>
          <span className="ml-2 text-sm text-muted-foreground">Generating a response</span>
        </div>
      </div>
    </div>
  );
}


