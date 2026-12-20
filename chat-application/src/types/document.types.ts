export type DocumentSource = 'local' | 'google-drive';

export interface LocalDocumentAttachment {
  id: string;
  source: 'local';
  file: File;
  name: string;
  size: number;
  mimeType: string;
  extension: string;
}

export interface GoogleDriveDocumentAttachment {
  id: string;
  source: 'google-drive';
  driveFileId: string;
  name: string;
  size?: number;
  mimeType: string;
  extension: string;
  url?: string;
  iconUrl?: string;
}

export type DocumentAttachment = LocalDocumentAttachment | GoogleDriveDocumentAttachment;

export const SUPPORTED_DOCUMENT_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.json'] as const;
export type SupportedDocumentExtension = (typeof SUPPORTED_DOCUMENT_EXTENSIONS)[number];

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_DOCUMENT_COUNT = 10;
