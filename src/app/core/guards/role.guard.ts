import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthenticationService } from '@core/auth/auth.service';
import { landingPage } from '@core/auth/landing-page';

export const roleGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const authService = inject(AuthenticationService);

  const currentUser = authService.user;
  if (!currentUser) {
    return router.createUrlTree(['/auth/signin'], {
      queryParams: { returnUrl: state.url },
    });
  }

  const expectedRoles = route.data?.['roles'] as Array<string> | undefined;
  const permission = route.data?.['permission'] as string | undefined;

  // A route without roles is open to both. Staff also need the route's permission, if it names one.
  if ((!expectedRoles?.length || expectedRoles.includes(currentUser.role)) &&
      (!permission || authService.can(permission))) {
    return true;
  }

  return router.createUrlTree([landingPage(authService)]);
};
