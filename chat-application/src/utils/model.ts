export type TaskType = 'SIMPLE' | 'CODING' | 'REASONING' | 'MANUAL' | string;

export interface ModelDisplayInfo {
  taskLabel: string;
  modelLabel: string;
  isFallback: boolean;
  fallbackNote?: string;
  description: string;
}

const MODEL_NAMES: Record<string, string> = {
  'gemini-3.5-flash-lite': 'Gemini 3.5 Flash Lite',
  'gemini-3.8-flash': 'Gemini 3.8 Flash',
  'gemini-4-hydrogen': 'Gemini 4 Hydrogen',
};

const TASK_LABELS: Record<string, string> = {
  SIMPLE: 'Simple',
  CODING: 'Coding',
  REASONING: 'Reasoning',
  MANUAL: 'Manual',
};

const TASK_DESCRIPTIONS: Record<string, string> = {
  SIMPLE: 'Fast response for straightforward questions.',
  CODING: 'Optimized for code, debugging, and technical tasks.',
  REASONING: 'Deep reasoning for complex analysis and multi-step problems.',
  MANUAL: 'You selected the model for this response.',
};

export function formatModelName(modelUsed: string): string {
  const normalized = modelUsed.trim().toLowerCase();
  if (MODEL_NAMES[normalized]) return MODEL_NAMES[normalized];
  // Fallback: make a readable label from the raw id
  return modelUsed
    .replace(/^gemini-/i, 'Gemini ')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function getModelDisplay(taskType: string, modelUsed: string): ModelDisplayInfo {
  const task = taskType.trim().toUpperCase();
  const modelNormalized = modelUsed.trim().toLowerCase();
  const taskLabel = TASK_LABELS[task] ?? taskType;
  const modelLabel = formatModelName(modelUsed);

  // Backend fallback rule: for REASONING, Hydrogen is tried first.
  // If it fails, backend falls back to Gemini 3.8 Flash.
  // Backend does NOT return a fallback flag, so infer from task+model.
  const isFallback = task === 'REASONING' && modelNormalized === 'gemini-3.8-flash';

  return {
    taskLabel,
    modelLabel,
    isFallback,
    fallbackNote: isFallback ? 'Fallback' : undefined,
    description: TASK_DESCRIPTIONS[task] ?? 'Routed automatically based on your question.',
  };
}
