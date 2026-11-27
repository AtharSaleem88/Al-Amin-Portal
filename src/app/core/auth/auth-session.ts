import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthSession {
  private readonly token = signal<string | null>(null);
  readonly accessToken = this.token.asReadonly();

  set(token: string | null): void {
    this.token.set(token);
  }
}
