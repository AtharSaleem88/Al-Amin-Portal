import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';
import { AccountApi } from '@data/account/account.api';
import { AuthSession } from './auth-session';

const USER_STORAGE_KEY = 'alamin.portal.user';

export interface PortalUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: 'Admin' | 'Staff';
  avatar: null;
  branchCode?: string;
  branchName?: string;
}

function readStoredUser(): PortalUser | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PortalUser> | null;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.email !== 'string' ||
        (parsed.role !== 'Admin' && parsed.role !== 'Staff')) {
      return null;
    }
    return {
      id: parsed.id,
      username: typeof parsed.username === 'string' ? parsed.username : parsed.email,
      name: typeof parsed.name === 'string' ? parsed.name : parsed.email,
      email: parsed.email,
      role: parsed.role,
      avatar: null,
      branchCode: typeof parsed.branchCode === 'string' ? parsed.branchCode : undefined,
      branchName: typeof parsed.branchName === 'string' ? parsed.branchName : undefined,
    };
  } catch {
    return null;
  }
}

function writeStoredUser(user: PortalUser | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors cleanly.
  }
}

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private readonly api = inject(AccountApi);
  private readonly authSession = inject(AuthSession);
  private readonly currentUser = new BehaviorSubject<PortalUser | null>(null);
  readonly currentUser$ = this.currentUser.asObservable();

  constructor() {
    this.restoreSession();
  }

  get user(): PortalUser | null {
    return this.currentUser.value;
  }

  get session(): string | null {
    return this.authSession.accessToken();
  }

  login(email: string, password: string) {
    return this.api.signIn({ email, password, rememberMe: false }).pipe(
      map(details => {
        const token = details.accessToken;
        const claims = token ? this.readClaims(token) : null;
        const role = this.isAdminClaim(claims)
          ? 'Admin'
          : details.userRole.some(role => ['staff', 'moderator'].includes(role.trim().toLowerCase())) ? 'Staff' : null;

        if (!token || !role) {
          throw new Error('This account does not have portal access.');
        }

        const user: PortalUser = {
          id: details.userId,
          username: details.userName,
          name: details.userName,
          email: details.userEmail,
          role,
          avatar: null,
        };
        this.authSession.set(token);
        writeStoredUser(user);
        this.currentUser.next(user);
        return user;
      }),
    );
  }

  logout(): void {
    this.authSession.set(null);
    writeStoredUser(null);
    this.currentUser.next(null);
  }

  private restoreSession(): void {
    const token = this.authSession.accessToken();
    if (!token) {
      writeStoredUser(null);
      return;
    }

    const claims = this.readClaims(token);
    const storedUser = readStoredUser();
    if (!claims || this.isTokenExpired(claims) || !storedUser) {
      this.logout();
      return;
    }

    if (this.isAdminClaim(claims) && storedUser.role !== 'Admin') {
      storedUser.role = 'Admin';
    }
    this.currentUser.next(storedUser);
  }

  private isAdminClaim(claims: Record<string, unknown> | null): boolean {
    return claims?.['alamin_admin'] === 'true' || claims?.['alamin_admin'] === true;
  }

  private isTokenExpired(claims: Record<string, unknown>): boolean {
    const exp = claims['exp'];
    return typeof exp === 'number' && Number.isFinite(exp) && exp * 1000 <= Date.now();
  }

  private readClaims(token: string): Record<string, unknown> | null {
    try {
      const payload = token.split('.')[1];
      if (!payload) return null;
      return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
  }
}
