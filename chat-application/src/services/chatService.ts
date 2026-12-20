import { api, publicApi } from '@/services/api';
import type {
  ChatConversation,
  ChatMessageExchange,
  ChatRequest,
  ChatResponse,
  CreateShareLinkRequest,
  ModelPreference,
  ShareLinkResponse,
  SharedConversationResponse,
} from '@/types/chat.types';

export const chatService = {
  async ask(message: string, modelPreference: ModelPreference, conversationId: number | null): Promise<ChatResponse> {
    const payload: ChatRequest = { message, modelPreference, conversationId };
    const { data } = await api.post<ChatResponse>('/api/chat/ask', payload);
    return data;
  },

  async analyzeDocument(params: {
    file?: File;
    files?: File[];
    question: string;
    modelPreference: ModelPreference;
    conversationId: number | null;
  }): Promise<ChatResponse> {
    const formData = new FormData();
    const files = params.files && params.files.length > 0 ? params.files : params.file ? [params.file] : [];

    for (const file of files) {
      // Backend multi-file contract uses `files`; keep sending this name for each file.
      formData.append('files', file);
    }

    // Preserve backward compatibility for existing single-file backend handling.
    if (files.length === 1) {
      formData.append('file', files[0]);
    }

    formData.append('question', params.question);
    formData.append('modelPreference', params.modelPreference);
    if (params.conversationId !== null && params.conversationId !== undefined) {
      formData.append('conversationId', String(params.conversationId));
    }

    const { data } = await api.post<ChatResponse>('/api/documents/analyze', formData);
    return data;
  },

  async getConversations(): Promise<ChatConversation[]> {
    const { data } = await api.get<ChatConversation[]>('/api/chat/conversations');
    return data;
  },

  async getMessages(conversationId: number): Promise<ChatMessageExchange[]> {
    const { data } = await api.get<ChatMessageExchange[]>(`/api/chat/conversations/${conversationId}/messages`);
    return data;
  },

  async deleteConversation(conversationId: number): Promise<void> {
    await api.delete(`/api/chat/conversations/${conversationId}`);
  },

  async createShareLink(conversationId: number, request?: CreateShareLinkRequest): Promise<ShareLinkResponse> {
    const payload: CreateShareLinkRequest = {
      expirationDays: request?.expirationDays ?? null,
    };
    const { data } = await api.post<ShareLinkResponse>(`/api/chat/conversations/${conversationId}/share`, payload);
    return data;
  },

  async revokeShareLink(conversationId: number): Promise<void> {
    await api.delete(`/api/chat/conversations/${conversationId}/share`);
  },

  async getSharedConversation(token: string): Promise<SharedConversationResponse> {
    const { data } = await publicApi.get<SharedConversationResponse>(`/api/public/shared-chats/${encodeURIComponent(token)}`);
    return data;
  },
};

