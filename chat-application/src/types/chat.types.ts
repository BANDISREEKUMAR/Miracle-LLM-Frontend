export type ModelPreference =
  | 'AUTO'
  | 'GEMINI_3_5_FLASH_LITE'
  | 'GEMINI_3_8_FLASH'
  | 'GEMINI_4_HYDROGEN';

export interface ChatRequest {
  message: string;
  modelPreference: ModelPreference;
  conversationId: number | null;
}

export interface ChatResponse {
  question: string;
  answer: string;
  taskType: 'SIMPLE' | 'CODING' | 'REASONING' | 'MANUAL' | string;
  modelUsed: string;
  conversationId: number;
}

export interface ChatConversation {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageExchange {
  id: number;
  question: string;
  answer: string;
  taskType: 'SIMPLE' | 'CODING' | 'REASONING' | 'MANUAL' | string;
  modelPreference?: ModelPreference | string | null;
  modelUsed: string;
  createdAt: string;
}

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  status: 'ready' | 'error';
  taskType?: string;
  modelUsed?: string;
  isFallback?: boolean;
  errorCode?: string;
  errorMessage?: string;
  prompt?: string;
  modelPreference?: ModelPreference;
}

export interface CreateShareLinkRequest {
  expirationDays?: number | null;
}

export interface ShareLinkResponse {
  shareUrl: string;
  createdAt: string;
  expiresAt: string | null;
}

export interface SharedConversationResponse {
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessageExchange[];
}

