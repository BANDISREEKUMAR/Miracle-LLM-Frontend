import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, type = 'text', ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          'flex h-11 w-full rounded-[var(--radius-md)] border bg-surface px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition-all duration-200',
          'focus:border-primary/70 focus:ring-2 focus:ring-[var(--ring)]',
          'disabled:cursor-not-allowed disabled:opacity-60',
          hasError
            ? 'border-danger/60 focus:border-danger focus:ring-danger/20'
            : 'border-border hover:border-[#3a4155]',
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = 'Input';
