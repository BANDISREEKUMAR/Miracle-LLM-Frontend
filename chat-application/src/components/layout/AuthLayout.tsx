import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BrainCircuit, Shield, Zap } from 'lucide-react';
import { Logo } from '@/components/common/Logo';

interface AuthLayoutProps {
  children: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
}

const features = [
  {
    icon: BrainCircuit,
    title: 'Automatic model routing',
    description: 'Every question is classified and routed to the right Gemini model.',
  },
  {
    icon: Zap,
    title: 'Built for real work',
    description: 'Get clear answers for coding, reasoning, and everyday questions.',
  },
  {
    icon: Shield,
    title: 'Secure by design',
    description: 'Your workspace is protected with authenticated access.',
  },
];

export function AuthLayout({ children, eyebrow, title, description }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="relative flex min-h-screen">
        {/* Ambient background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 left-[-10%] h-[28rem] w-[28rem] rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-[-10%] right-[-5%] h-[24rem] w-[24rem] rounded-full bg-[#8a7cff]/10 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(107,131,255,0.08),transparent_55%)]" />
        </div>

        {/* Left brand panel */}
        <div className="relative hidden w-[48%] flex-col justify-between border-r border-border/70 px-10 py-10 lg:flex xl:px-16 xl:py-14">
          <Logo />
          <div className="max-w-xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-medium tracking-wide text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Intelligent multi-model AI
            </p>
            <h1 className="text-4xl font-semibold leading-[1.15] tracking-[-0.03em] text-balance xl:text-5xl">
              Your ideas. Multiple models.{' '}
              <span className="bg-gradient-to-r from-[#8b9aff] to-[#b0a6ff] bg-clip-text text-transparent">
                One intelligent workspace.
              </span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-muted-foreground">
              Ask questions, solve problems, explore ideas, and get intelligent responses powered by Gemini.
            </p>

            <div className="mt-10 space-y-5">
              {features.map((feature) => (
                <div key={feature.title} className="flex gap-4">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-elevated/70 text-primary">
                    <feature.icon size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{feature.title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Powered by Google Gemini · Secure JWT authentication
          </p>
        </div>

        {/* Right form panel */}
        <div className="relative flex flex-1 flex-col px-5 py-6 sm:px-8 lg:px-10 xl:px-16">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Logo size="sm" />
          </div>
          <div className="flex flex-1 items-center justify-center py-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="w-full max-w-[440px]"
            >
              <div className="mb-8">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  {eyebrow}
                </p>
                <h2 className="text-3xl font-semibold tracking-[-0.02em] text-foreground">{title}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-surface/70 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.12),0_12px_40px_rgba(0,0,0,0.18)] backdrop-blur-sm sm:p-7">
                {children}
              </div>

              <p className="mt-6 text-center text-xs leading-5 text-muted-foreground lg:hidden">
                Powered by Google Gemini · Secure JWT authentication
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
