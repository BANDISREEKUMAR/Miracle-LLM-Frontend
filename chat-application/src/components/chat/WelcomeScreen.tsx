import { motion } from 'framer-motion';
import { Code2, Bug, Server, Lightbulb, ArrowUpRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { firstName } from '@/utils/format';
import { cn } from '@/utils/cn';

interface WelcomeScreenProps {
  onSuggestionSelect: (prompt: string) => void;
  disabled?: boolean;
}

const suggestions = [
  {
    icon: Lightbulb,
    label: 'Explain a concept',
    prompt: 'Explain Spring Boot dependency injection with a practical example.',
    color: 'text-amber-300',
    bg: 'bg-amber-400/10 border-amber-400/15',
  },
  {
    icon: Bug,
    label: 'Debug an error',
    prompt: 'Help me debug a NullPointerException in a Java Spring Boot service. What are the common causes and how should I fix it?',
    color: 'text-rose-300',
    bg: 'bg-rose-400/10 border-rose-400/15',
  },
  {
    icon: Server,
    label: 'Design an API',
    prompt: 'Design a clean REST API for a task management system using Spring Boot. Include endpoints, request/response shapes, and best practices.',
    color: 'text-sky-300',
    bg: 'bg-sky-400/10 border-sky-400/15',
  },
  {
    icon: Code2,
    label: 'Analyze architecture',
    prompt: 'Compare monolithic and microservices architecture for a growing SaaS product. When should a team choose each approach?',
    color: 'text-violet-300',
    bg: 'bg-violet-400/10 border-violet-400/15',
  },
];

export function WelcomeScreen({ onSuggestionSelect, disabled }: WelcomeScreenProps) {
  const { user } = useAuth();
  const name = firstName(user?.fullName || '');

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-3xl text-center"
      >
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-[0_0_0_1px_rgba(107,131,255,0.08),0_10px_30px_rgba(107,131,255,0.12)]">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2l1.9 4.6L18.5 8.5l-4.6 1.9L12 15l-1.9-4.6L5.5 8.5l4.6-1.9L12 2Z" fill="currentColor" opacity="0.95"/>
            <path d="M18.2 14.2l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9.9-2.2Z" fill="currentColor" opacity="0.65"/>
          </svg>
        </div>

        <p className="mb-3 text-sm font-medium text-primary">Good to see you, {name}</p>
        <h1 className="text-balance text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-4xl lg:text-5xl">
          Your ideas. Multiple models.{' '}
          <span className="bg-gradient-to-r from-[#8b9aff] to-[#b6a8ff] bg-clip-text text-transparent">
            One intelligent workspace.
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
          Ask questions, solve problems, explore ideas, and get intelligent responses powered by Gemini.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
        className="mt-10 grid w-full max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {suggestions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              disabled={disabled}
              onClick={() => onSuggestionSelect(item.prompt)}
              className={cn(
                'group flex w-full items-start gap-4 rounded-2xl border border-border bg-surface/50 p-4 text-left transition-all duration-200',
                'hover:border-primary/25 hover:bg-surface-elevated hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                'disabled:cursor-not-allowed disabled:opacity-60',
              )}
            >
              <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', item.bg, item.color)}>
                <Icon size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-foreground">{item.label}</p>
                  <ArrowUpRight
                    size={15}
                    className="shrink-0 text-muted-foreground/60 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                  />
                </div>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground line-clamp-2">
                  {item.prompt}
                </p>
              </div>
            </button>
          );
        })}
      </motion.div>

      <p className="mt-8 text-xs text-muted-foreground/80">
        Miracle LLM automatically selects the best Gemini model for your question.
      </p>
    </div>
  );
}


