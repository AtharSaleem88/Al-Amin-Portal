import { type HttpEvent, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '@core/config/runtime-config';
import { currentLoaderMode, runInLoaderMode } from './loader-mode';
import { RequestLoadingService } from './request-loading.service';

/** Shows the loader for every API request until it succeeds, fails or is cancelled. */
export const loadingInterceptor: HttpInterceptorFn = (request, next) => {
  const api = new URL(inject(APP_CONFIG).apiBaseUrl + '/', document.baseURI);
  const target = new URL(request.url, document.baseURI);
  if (target.origin !== api.origin || !target.pathname.startsWith(api.pathname)) return next(request);

  const loading = inject(RequestLoadingService);
  const mode = currentLoaderMode();
  const response = next(request);
  return new Observable<HttpEvent<unknown>>(observer => {
    const finish = loading.begin(mode);
    // Requests that start in answer to this one use the same loader.
    const subscription = response.subscribe({
      next: event => runInLoaderMode(mode, () => observer.next(event)),
      error: error => runInLoaderMode(mode, () => observer.error(error)),
      complete: () => runInLoaderMode(mode, () => observer.complete()),
    });
    return () => {
      subscription.unsubscribe();
      finish();
    };
  });
};
