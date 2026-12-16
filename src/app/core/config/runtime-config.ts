import { InjectionToken } from '@angular/core';

export interface RuntimeConfig {
  apiBaseUrl: string;
  cdnBaseUrl: string | null;
  googleMapsBrowserKey?: string;
}

export const APP_CONFIG = new InjectionToken<RuntimeConfig>('APP_CONFIG');

export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  const response = await fetch(new URL('app-config.json', document.baseURI), { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Unable to load portal configuration.');
  }

  const values: unknown = await response.json();
  if (!values || typeof values !== 'object' ||
      !('apiBaseUrl' in values) || typeof values.apiBaseUrl !== 'string' ||
      !('cdnBaseUrl' in values) || (values.cdnBaseUrl !== null && typeof values.cdnBaseUrl !== 'string')) {
    throw new Error('Invalid portal configuration.');
  }

  const apiBaseUrl = values.apiBaseUrl.replace(/\/+$/, '');
  if (!/^\/(?!\/)/.test(apiBaseUrl) && !/^https:\/\//i.test(apiBaseUrl)) {
    throw new Error('Configure a same-origin API path or an absolute HTTPS API URL.');
  }

  const googleMapsBrowserKey = readMapsKey(values) ?? await loadLocalMapsKey();
  return {
    apiBaseUrl,
    cdnBaseUrl: values.cdnBaseUrl,
    googleMapsBrowserKey,
  };
}

function readMapsKey(values: unknown): string | undefined {
  if (values && typeof values === 'object' && 'googleMapsBrowserKey' in values &&
      typeof values.googleMapsBrowserKey === 'string') {
    return values.googleMapsBrowserKey.trim() || undefined;
  }
  return undefined;
}

async function loadLocalMapsKey(): Promise<string | undefined> {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return undefined;
  try {
    const response = await fetch(new URL('app-config.local.json', document.baseURI), { cache: 'no-store' });
    return response.ok ? readMapsKey(await response.json()) : undefined;
  } catch {
    return undefined;
  }
}
