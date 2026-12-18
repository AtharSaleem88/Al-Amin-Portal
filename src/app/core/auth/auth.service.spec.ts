import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { AccountApi } from '@data/account/account.api';
import { AuthSession } from './auth-session';
import { AuthenticationService } from './auth.service';

describe('Portal sign-in roles and session persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  for (const [backendRole, adminClaim, portalRole] of [
    ['Admin', true, 'Admin'],
    ['Staff', false, 'Staff'],
    ['Moderator', false, 'Staff'],
    ['Rider', false, null],
    ['Customer', false, null],
  ] as const) {
    it(`handles ${backendRole} accounts`, async () => {
      const payload = btoa(JSON.stringify({ alamin_admin: adminClaim }));
      TestBed.configureTestingModule({
        providers: [{
          provide: AccountApi,
          useValue: { signIn: () => of({
            userId: 'account', userName: 'Test account', userEmail: 'test@example.test',
            userRole: [backendRole], accessToken: `header.${payload}.signature`,
          }) },
        }],
      });

      const auth = TestBed.inject(AuthenticationService);
      const login = firstValueFrom(auth.login('test@example.test', 'test-password'));
      if (portalRole === null) {
        await expectAsync(login).toBeRejectedWithError('This account does not have portal access.');
        expect(auth.session).toBeNull();
      } else {
        expect((await login).role).toBe(portalRole);
      }
    });
  }

  it('restores active session across page refresh and clears expired tokens', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const validPayload = btoa(JSON.stringify({ alamin_admin: true, exp: futureExp }));
    const mockAccountApi = {
      signIn: () => of({
        userId: 'u-1', userName: 'Admin User', userEmail: 'admin@example.test',
        userRole: ['Admin'], accessToken: `header.${validPayload}.signature`,
      }),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: AccountApi, useValue: mockAccountApi }],
    });
    const authBeforeRefresh = TestBed.inject(AuthenticationService);
    await firstValueFrom(authBeforeRefresh.login('admin@example.test', 'secret'));
    expect(authBeforeRefresh.session).toBeTruthy();

    // Simulate full Angular app restart after page refresh
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: AccountApi, useValue: mockAccountApi }],
    });
    const authAfterRefresh = TestBed.inject(AuthenticationService);
    expect(authAfterRefresh.session).toBe(`header.${validPayload}.signature`);
    expect(authAfterRefresh.user?.email).toBe('admin@example.test');
    expect(authAfterRefresh.user?.role).toBe('Admin');

    // Simulate expired token in storage
    const expiredPayload = btoa(JSON.stringify({ alamin_admin: true, exp: Math.floor(Date.now() / 1000) - 60 }));
    localStorage.setItem('alamin.portal.accessToken', `header.${expiredPayload}.signature`);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [AuthSession, { provide: AccountApi, useValue: mockAccountApi }],
    });
    const authExpired = TestBed.inject(AuthenticationService);
    expect(authExpired.session).toBeNull();
    expect(authExpired.user).toBeNull();
  });
});
