import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, switchMap, EMPTY, merge, retry, timer, map } from 'rxjs';
import { AuthenticationService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/runtime-config';

@Injectable({ providedIn: 'root' })
export class OrderEventsService {
  private readonly auth = inject(AuthenticationService);
  private readonly config = inject(APP_CONFIG);
  private readonly changed = new Subject<void>();
  readonly changed$ = this.changed.asObservable();
  readonly connected = signal(false);
  constructor() {
    this.auth.currentUser$.pipe(switchMap(user => user ? merge(
      this.connect().pipe(retry({ delay: (_error, attempt) => timer(Math.min(30000, 1000 * 2 ** Math.min(attempt, 5))) })),
      timer(20000, 20000).pipe(map(() => undefined)),
    ) : EMPTY), takeUntilDestroyed()).subscribe(() => this.changed.next());
    inject(DestroyRef).onDestroy(() => this.changed.complete());
  }
  private connect(): Observable<void> {
    return new Observable(observer => {
      const controller = new AbortController();
      const run = async () => {
        try {
          const response = await fetch(this.config.apiBaseUrl + '/orders/events', {
            headers: { Authorization: 'Bearer ' + this.auth.session, Accept: 'text/event-stream' },
            credentials: 'omit', cache: 'no-store', signal: controller.signal,
          });
          if (!response.ok || !response.body) throw new Error('Order event connection unavailable');
          this.connected.set(true);
          const reader = response.body.getReader(), decoder = new TextDecoder();
          let pending = '';
          try {
            while (!controller.signal.aborted) {
              const result = await reader.read(); if (result.done) throw new Error('Order event connection closed');
              pending += decoder.decode(result.value, { stream: true }).replace(/\r/g, '');
              let boundary: number;
              while ((boundary = pending.indexOf('\n\n')) >= 0) {
                const event = pending.slice(0, boundary); pending = pending.slice(boundary + 2);
                if (event.split('\n').some(line => line.startsWith('data:'))) observer.next();
              }
            }
          } finally { reader.releaseLock(); }
        } catch (error) { if (!controller.signal.aborted) observer.error(error); }
      };
      void run();
      return () => { controller.abort(); this.connected.set(false); };
    });
  }
}
