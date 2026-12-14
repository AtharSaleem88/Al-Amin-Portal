import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { AccountApi } from '@data/account/account.api';
import { AuthenticationService } from './auth.service';

describe('Portal sign-in roles', () => {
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
});
