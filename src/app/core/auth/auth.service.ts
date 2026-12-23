import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { AccountApi } from '@data/account/account.api';
import { AuthSession } from './auth-session';
import { OrderSoundService } from '@core/services/order-sound.service';

interface PortalUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: 'Admin' | 'Staff';
  avatar: null;
  permissions: readonly string[];
  branchCode?: string;
  branchName?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private readonly api = inject(AccountApi);
  private readonly authSession = inject(AuthSession);
  private readonly orderSound = inject(OrderSoundService);
  private readonly currentUser = new BehaviorSubject<PortalUser | null>(null);
  readonly currentUser$ = this.currentUser.asObservable();

  get user(): PortalUser | null {
    return this.currentUser.value;
  }

  get session(): string | null {
    return this.authSession.accessToken();
  }

  /** Whether the signed-in account may use a permission. Pages behind the sign-in guard always have a user. */
  can(permission: string): boolean {
    const user = this.user;
    return !user || user.role === 'Admin' || user.permissions.includes(permission);
  }

  login(email: string, password: string) {
    if (this.orderSound.enabled()) void this.orderSound.unlock();
    return this.api.signIn({ email, password, rememberMe: false }).pipe(
      switchMap(details => {
        const token = details.accessToken;
        const claims = token ? this.readClaims(token) : null;
        const role = claims?.['alamin_admin'] === 'true' || claims?.['alamin_admin'] === true
          ? 'Admin'
          : details.userRole.some(role => !['customer', 'rider'].includes(role.trim().toLowerCase())) ? 'Staff' : null;

        if (!token || !role) {
          return throwError(() => new Error('This account does not have portal access.'));
        }

        const user: PortalUser = {
          id: details.userId,
          username: details.userName,
          name: details.userName,
          email: details.userEmail,
          role,
          avatar: null,
          permissions: [],
        };
        this.authSession.set(token);
        const permissions = role === 'Admin' ? of<string[]>([]) : this.api.myPermissions();
        return permissions.pipe(
          map(granted => ({ ...user, permissions: granted })),
          tap(signedIn => this.currentUser.next(signedIn)),
          catchError(error => {
            this.authSession.set(null);
            return throwError(() => error);
          }),
        );
      }),
    );
  }

  logout(): void {
    this.authSession.set(null);
    this.currentUser.next(null);
  }

  private readClaims(token: string): Record<string, unknown> | null {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
  }
}
