import { Cpu, Sparkles, Zap, ArrowRightLeft, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/utils/cn';
import { getModelDisplay } from '@/utils/model';

interface ModelBadgeProps {
  taskType: string;
  modelUsed: string;
  className?: string;
  compact?: boolean;
}

const TASK_STYLES: Record<string, { chip: string; icon: typeof Zap }> = {
  SIMPLE: {
    chip: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    icon: Zap,
  },
  CODING: {
    chip: 'bg-sky-500/10 text-sky-300 border-sky-500/20',
    icon: Cpu,
  },
  REASONING: {
    chip: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
    icon: Sparkles,
  },
  MANUAL: {
    chip: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    icon: SlidersHorizontal,
  },
};

const DEFAULT_STYLE = {
  chip: 'bg-primary/10 text-primary border-primary/20',
  icon: Sparkles,
};

export function ModelBadge({ taskType, modelUsed, className, compact = false }: ModelBadgeProps) {
  const info = getModelDisplay(taskType, modelUsed);
  const taskKey = taskType.trim().toUpperCase();
  const style = TASK_STYLES[taskKey] ?? DEFAULT_STYLE;
  const Icon = style.icon;

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-2',
        className,
      )}
      aria-label={`Task ${info.taskLabel}. Model ${info.modelLabel}${info.isFallback ? '. Fallback used.' : ''}`}
    >
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]',
          style.chip,
        )}
      >
        <Icon size={12} />
        {info.taskLabel}
      </span>

      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-primary/80" aria-hidden="true" />
        <span className="text-foreground/85">{info.modelLabel}</span>
        {info.isFallback && (
          <span className="inline-flex items-center gap-1 text-amber-300/90">
            <span className="text-muted-foreground/60">·</span>
            <ArrowRightLeft size={11} aria-hidden="true" />
            <span>Fallback</span>
          </span>
        )}
      </span>

      {!compact && (
        <span className="hidden text-[11px] text-muted-foreground/80 sm:inline">
          {info.description}
        </span>
      )}
    </div>
  );
}
