import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';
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

  login(email: string, password: string) {
    if (this.orderSound.enabled()) void this.orderSound.unlock();
    return this.api.signIn({ email, password, rememberMe: false }).pipe(
      map(details => {
        const token = details.accessToken;
        const claims = token ? this.readClaims(token) : null;
        const role = claims?.['alamin_admin'] === 'true' || claims?.['alamin_admin'] === true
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
        this.currentUser.next(user);
        return user;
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
