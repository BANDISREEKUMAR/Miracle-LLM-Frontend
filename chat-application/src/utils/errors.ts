import { ApiRequestError } from '@/types/api.types';

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

export function getErrorMessage(error: unknown, fallback = FALLBACK_MESSAGE): string {
  if (error instanceof ApiRequestError) {
    return error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message || fallback;
  }
  if (typeof error === 'string' && error.trim()) return error;
  return fallback;
}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) return 'Invalid email or password.';
    if (error.status === 409) return error.message || 'An account already exists with this email.';
    if (error.code === 'VALIDATION_ERROR') return error.message;
    if (error.status >= 500) return 'We could not reach the server right now. Please try again.';
    return error.message || 'Authentication failed. Please try again.';
  }
  return getErrorMessage(error, 'Authentication failed. Please try again.');
}

export function getChatErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    switch (error.code) {
      case 'AI_QUOTA_EXCEEDED':
        return 'The AI service has reached its rate limit. Please wait a moment and try again.';
      case 'AI_MODEL_UNAVAILABLE':
        return 'The selected AI model is temporarily unavailable. Please try again shortly.';
      case 'AI_PROVIDER_TIMEOUT':
        return 'The AI provider took too long to respond. Please try again.';
      case 'AI_CONNECTION_ERROR':
        return 'We could not connect to the AI provider. Check your connection and try again.';
      case 'AI_PROVIDER_ERROR':
        return 'The AI provider could not process this request. Please try again.';
      case 'VALIDATION_ERROR':
        return error.message || 'Your message could not be processed. Please review it and try again.';
      case 'INTERNAL_SERVER_ERROR':
        return 'An unexpected server error occurred. Please try again.';
      default:
        if (error.status === 401) return 'Your session has expired. Please sign in again.';
        if (error.status === 403) return 'You do not have permission to perform this action.';
        if (error.status >= 500) return 'The server encountered an error. Please try again.';
        return error.message || 'Could not get a response. Please try again.';
    }
  }
  return getErrorMessage(error, 'Could not get a response. Please try again.');
}
