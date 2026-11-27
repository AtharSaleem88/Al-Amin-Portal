import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthenticationService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/runtime-config';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const config = inject(APP_CONFIG);
  const api = new URL(config.apiBaseUrl + '/', document.baseURI);
  const target = new URL(request.url, document.baseURI);
  if (target.origin !== api.origin || !target.pathname.startsWith(api.pathname) ||
      target.pathname.toLowerCase() === (api.pathname + 'Account/Login').toLowerCase()) {
    return next(request);
  }

  const auth = inject(AuthenticationService);
  const router = inject(Router);
  const token = auth.session;
  if (!token) return next(request);

  return next(request.clone({ setHeaders: { Authorization: 'Bearer ' + token } })).pipe(
    catchError(error => {
      if (error instanceof HttpErrorResponse && error.status === 401 && auth.session === token) {
        auth.logout();
        void router.navigate(['/auth/signin'], {
          queryParams: { returnUrl: router.url, expired: true },
        });
      }
      return throwError(() => error);
    }),
  );
};
