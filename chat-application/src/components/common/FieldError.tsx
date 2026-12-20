import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export function FieldError({
  id,
  children,
  className,
}: {
  id?: string;
  children?: ReactNode;
  className?: string;
}) {
  if (!children) return null;
  return (
    <p id={id} className={cn('text-xs text-danger leading-relaxed', className)} role="alert">
      {children}
    </p>
  );
}
