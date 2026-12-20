import { Sparkles } from 'lucide-react';
import { cn } from '@/utils/cn';

interface LogoProps {
  size?: 'sm' | 'md';
  showText?: boolean;
  className?: string;
}

export function Logo({ size = 'md', showText = true, className }: LogoProps) {
  const iconSize = size === 'sm' ? 18 : 20;
  const box = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center bg-gradient-to-br from-[#6b83ff] to-[#8a7cff] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_8px_20px_rgba(107,131,255,0.28)]',
          box,
        )}
      >
        <Sparkles size={iconSize} strokeWidth={2.1} />
        <span className="absolute inset-0 rounded-[inherit] bg-white/10 mix-blend-overlay" />
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-[0.95rem] font-semibold tracking-[-0.01em] text-foreground">
            Miracle <span className="text-primary">LLM</span>
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Multi-model workspace
          </span>
        </div>
      )}
    </div>
  );
}

