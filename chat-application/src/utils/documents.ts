import { createId } from '@/utils/format';
import {
  MAX_DOCUMENT_SIZE_BYTES,
  SUPPORTED_DOCUMENT_EXTENSIONS,
  type DocumentAttachment,
  type LocalDocumentAttachment,
  type SupportedDocumentExtension,
} from '@/types/document.types';

const EXTENSION_MIME_MAP: Record<SupportedDocumentExtension, string[]> = {
  '.pdf': ['application/pdf'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  '.json': ['application/json', 'text/json', 'application/octet-stream'],
};

export function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx < 0) return '';
  return name.slice(idx).toLowerCase();
}

export function isSupportedDocumentExtension(extension: string): extension is SupportedDocumentExtension {
  return (SUPPORTED_DOCUMENT_EXTENSIONS as readonly string[]).includes(extension.toLowerCase());
}

export function getSupportedDocumentAccept(): string {
  return '.pdf,.docx,.xlsx,.json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/json';
}

export function formatFileSize(bytes?: number): string {
  if (bytes === undefined || Number.isNaN(bytes) || bytes < 0) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getDocumentLabel(extension: string): string {
  switch (extension.toLowerCase()) {
    case '.pdf':
      return 'PDF';
    case '.docx':
      return 'Word';
    case '.xlsx':
      return 'Excel';
    case '.json':
      return 'JSON';
    default:
      return 'File';
  }
}

export function validateDocumentFile(file: File): string | null {
  const extension = getFileExtension(file.name);
  if (!isSupportedDocumentExtension(extension)) {
    return `"${file.name}" is not supported. Allowed formats: PDF, DOCX, XLSX, JSON.`;
  }

  const mime = (file.type || '').toLowerCase();
  const allowedMimes = EXTENSION_MIME_MAP[extension];
  // Some browsers/OSes provide empty MIME type; extension check is the primary guard.
  if (mime && !allowedMimes.includes(mime) && !(extension === '.json' && mime.endsWith('+json'))) {
    // Allow common browser MIME mismatches but still require a sensible extension.
    // If extension is supported, we accept to avoid false negatives.
  }

  if (file.size <= 0) {
    return `"${file.name}" is empty.`;
  }

  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return `"${file.name}" is too large. Maximum size is 10 MB.`;
  }

  return null;
}

export function createLocalDocumentAttachment(file: File): LocalDocumentAttachment {
  const extension = getFileExtension(file.name);
  return {
    id: createId(),
    source: 'local',
    file,
    name: file.name,
    size: file.size,
    mimeType: file.type || 'application/octet-stream',
    extension,
  };
}

export function isDuplicateAttachment(
  existing: DocumentAttachment[],
  candidate:
    | { source: 'local'; name: string; size: number; lastModified?: number }
    | { source: 'google-drive'; driveFileId: string },
): boolean {
  if (candidate.source === 'local') {
    return existing.some(
      (item) =>
        item.source === 'local' &&
        item.name === candidate.name &&
        item.size === candidate.size &&
        (candidate.lastModified === undefined || item.file.lastModified === candidate.lastModified),
    );
  }
  return existing.some((item) => item.source === 'google-drive' && item.driveFileId === candidate.driveFileId);
}
