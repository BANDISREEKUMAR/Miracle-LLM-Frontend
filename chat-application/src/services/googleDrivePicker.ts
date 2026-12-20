import { createId } from '@/utils/format';
import type { GoogleDriveDocumentAttachment } from '@/types/document.types';
import { getFileExtension } from '@/utils/documents';

type PickerCallbackData = {
  action: string;
  docs?: Array<{
    id: string;
    name: string;
    mimeType: string;
    sizeBytes?: number | string;
    url?: string;
    iconUrl?: string;
  }>;
};

type GooglePickerBuilder = {
  setDeveloperKey: (key: string) => GooglePickerBuilder;
  setAppId: (appId: string) => GooglePickerBuilder;
  setOAuthToken: (token: string) => GooglePickerBuilder;
  addView: (view: unknown) => GooglePickerBuilder;
  enableFeature: (feature: unknown) => GooglePickerBuilder;
  setCallback: (cb: (data: PickerCallbackData) => void) => GooglePickerBuilder;
  build: () => { setVisible: (visible: boolean) => void };
};

type GooglePickerApi = {
  Action: { PICKED: string; CANCEL: string };
  Feature: { MULTISELECT_ENABLED: unknown };
  ViewId: { DOCS: unknown };
  DocsView: new (viewId?: unknown) => {
    setIncludeFolders: (v: boolean) => GoogleDocsView;
    setMimeTypes: (types: string) => GoogleDocsView;
    setSelectFolderEnabled: (v: boolean) => GoogleDocsView;
  };
  PickerBuilder: new () => GooglePickerBuilder;
};

type GoogleDocsView = {
  setIncludeFolders: (v: boolean) => GoogleDocsView;
  setMimeTypes: (types: string) => GoogleDocsView;
  setSelectFolderEnabled: (v: boolean) => GoogleDocsView;
};

declare global {
  interface Window {
    gapi?: {
      load: (api: string, cb: { callback: () => void; onerror?: () => void }) => void;
    };
    google?: {
      picker?: GooglePickerApi;
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string; error_description?: string }) => void;
          }) => { requestAccessToken: (options?: { prompt?: string }) => void };
        };
      };
    };
  }
}

const GOOGLE_API_SCRIPT = 'https://apis.google.com/js/api.js';
const GOOGLE_GSI_SCRIPT = 'https://accounts.google.com/gsi/client';
const PICKER_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const PICKER_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/json',
  'text/json',
].join(',');

let gapiLoadPromise: Promise<void> | null = null;
let gsiLoadPromise: Promise<void> | null = null;

function getConfig() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const apiKey = import.meta.env.VITE_GOOGLE_API_KEY?.trim();
  const appId = import.meta.env.VITE_GOOGLE_APP_ID?.trim();
  return { clientId, apiKey, appId };
}

export function isGoogleDrivePickerConfigured(): boolean {
  const { clientId, apiKey, appId } = getConfig();
  return Boolean(clientId && apiKey && appId);
}

function loadScript(src: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Google Drive picker is only available in the browser.'));
      return;
    }
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

async function ensureGapiLoaded(): Promise<void> {
  if (window.gapi) return;
  if (!gapiLoadPromise) {
    gapiLoadPromise = loadScript(GOOGLE_API_SCRIPT, 'google-api-script').then(() => {
      if (!window.gapi) throw new Error('Google API failed to initialize.');
    });
  }
  await gapiLoadPromise;
}

async function ensureGsiLoaded(): Promise<void> {
  if (window.google?.accounts?.oauth2) return;
  if (!gsiLoadPromise) {
    gsiLoadPromise = loadScript(GOOGLE_GSI_SCRIPT, 'google-gsi-script').then(() => {
      if (!window.google?.accounts?.oauth2) throw new Error('Google Identity Services failed to initialize.');
    });
  }
  await gsiLoadPromise;
}

function loadPickerApi(): Promise<void> {
  return new Promise((resolve, reject) => {
    const gapi = window.gapi;
    if (!gapi) {
      reject(new Error('Google API is not available.'));
      return;
    }
    gapi.load('picker', {
      callback: () => resolve(),
      onerror: () => reject(new Error('Google Picker failed to load.')),
    });
  });
}

async function getAccessToken(clientId: string): Promise<string> {
  await ensureGsiLoaded();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) throw new Error('Google Identity Services is not available.');

  return new Promise((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: PICKER_SCOPE,
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || response.error || 'Google authorization failed.'));
          return;
        }
        if (!response.access_token) {
          reject(new Error('Google authorization did not return an access token.'));
          return;
        }
        resolve(response.access_token);
      },
    });

    try {
      tokenClient.requestAccessToken({ prompt: '' });
    } catch {
      reject(new Error('Could not start Google authorization.'));
    }
  });
}

function normalizePickedDocs(data: PickerCallbackData): GoogleDriveDocumentAttachment[] {
  const docs = data.docs ?? [];
  return docs.map((doc) => {
    const size = typeof doc.sizeBytes === 'string' ? Number(doc.sizeBytes) : doc.sizeBytes;
    return {
      id: createId(),
      source: 'google-drive' as const,
      driveFileId: doc.id,
      name: doc.name,
      mimeType: doc.mimeType,
      extension: getFileExtension(doc.name),
      size: Number.isFinite(size) ? size : undefined,
      url: doc.url,
      iconUrl: doc.iconUrl,
    };
  });
}

export async function openGoogleDrivePicker(): Promise<GoogleDriveDocumentAttachment[]> {
  const { clientId, apiKey, appId } = getConfig();
  if (!clientId || !apiKey || !appId) {
    throw new Error('Google Drive is not configured. Please set VITE_GOOGLE_CLIENT_ID, VITE_GOOGLE_API_KEY, and VITE_GOOGLE_APP_ID.');
  }

  await ensureGapiLoaded();
  await loadPickerApi();

  const pickerApi = window.google?.picker;
  if (!pickerApi) {
    throw new Error('Google Picker is not available.');
  }

  const accessToken = await getAccessToken(clientId);

  return new Promise((resolve, reject) => {
    try {
      const view = new pickerApi.DocsView(pickerApi.ViewId.DOCS);
      view.setIncludeFolders(false);
      view.setSelectFolderEnabled(false);
      view.setMimeTypes(PICKER_MIME_TYPES);

      const picker = new pickerApi.PickerBuilder()
        .setDeveloperKey(apiKey)
        .setAppId(appId)
        .setOAuthToken(accessToken)
        .addView(view)
        .enableFeature(pickerApi.Feature.MULTISELECT_ENABLED)
        .setCallback((data: PickerCallbackData) => {
          if (data.action === pickerApi.Action.CANCEL) {
            resolve([]);
            return;
          }
          if (data.action === pickerApi.Action.PICKED) {
            resolve(normalizePickedDocs(data));
          }
        })
        .build();

      picker.setVisible(true);
    } catch (error) {
      reject(error instanceof Error ? error : new Error('Could not open Google Drive picker.'));
    }
  });
}
