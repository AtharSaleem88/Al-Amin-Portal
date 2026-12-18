import { Injectable, signal } from '@angular/core';

const TOKEN_STORAGE_KEY = 'alamin.portal.accessToken';

function readStoredToken(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors cleanly.
  }
}

@Injectable({ providedIn: 'root' })
export class AuthSession {
  private readonly token = signal<string | null>(readStoredToken());
  readonly accessToken = this.token.asReadonly();

  set(token: string | null): void {
    writeStoredToken(token);
    this.token.set(token);
  }
}
