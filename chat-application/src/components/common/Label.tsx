import type { LabelHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children: ReactNode;
}

export function Label({ className, children, ...props }: LabelProps) {
  return (
    <label
      className={cn('text-sm font-medium text-foreground/92 leading-none', className)}
      {...props}
    >
      {children}
    </label>
  );
}
