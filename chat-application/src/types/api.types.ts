export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
}

export interface ApiMessageError {
  message: string;
}

export type ApiErrorBody = ApiErrorResponse | ApiMessageError | Record<string, unknown>;

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  path?: string;
  timestamp?: string;
  details?: ApiErrorBody;

  constructor(params: {
    message: string;
    status: number;
    code?: string;
    path?: string;
    timestamp?: string;
    details?: ApiErrorBody;
  }) {
    super(params.message);
    this.name = 'ApiRequestError';
    this.status = params.status;
    this.code = params.code;
    this.path = params.path;
    this.timestamp = params.timestamp;
    this.details = params.details;
  }
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.status === 'number' &&
    typeof v.message === 'string' &&
    typeof v.code === 'string' &&
    typeof v.error === 'string'
  );
}

export function isApiMessageError(value: unknown): value is ApiMessageError {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.message === 'string' && typeof v.code !== 'string';
}
