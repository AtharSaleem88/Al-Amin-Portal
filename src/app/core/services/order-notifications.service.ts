import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { catchError, exhaustMap, filter, fromEvent, merge, of, switchMap, timer, timeout } from 'rxjs';
import { loaderMode } from '@core/http/loader-mode';
import { ToastrService } from 'ngx-toastr';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthenticationService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/runtime-config';
import { OrderSoundService } from './order-sound.service';
import { OrderEventsService } from './order-events.service';

export interface OrderNotification { id: string; orderNo: string | null; placedAt: string | null; total: number; status: string; }

@Injectable({ providedIn: 'root' })
export class OrderNotificationsService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);
  private readonly auth = inject(AuthenticationService);
  private readonly document = inject(DOCUMENT);
  private readonly toast = inject(ToastrService);
  readonly sound = inject(OrderSoundService);
  private readonly events = inject(OrderEventsService);
  readonly items = signal<OrderNotification[]>([]);
  readonly unavailable = signal(false);
  readonly loading = signal(false);
  private readonly read = signal<string[]>([]);
  readonly unread = computed(() => this.items().filter(item => !this.read().includes(item.id)).length);
  private storageKey = '';
  private seen = new Set<string>();
  private initialized = false;

  constructor() {
    this.auth.currentUser$.pipe(switchMap(user => {
      this.items.set([]);
      this.seen.clear();
      this.initialized = false;
      this.unavailable.set(false);
      this.loading.set(!!user);
      this.storageKey = user ? `alamin-order-notifications:${user.id}` : '';
      this.read.set(this.loadRead());
      if (!user) return of(null);
      // One request at a time; switching accounts cancels the previous request and timer.
      const resumed = fromEvent(this.document, 'visibilitychange').pipe(filter(() => !this.document.hidden));
      return merge(of(null), this.events.changed$, resumed).pipe(switchMap(() =>
        this.http.get<OrderNotification[]>(this.config.apiBaseUrl + '/orders/recent').pipe(
          loaderMode('none'),
          timeout(15000),
          catchError(() => { this.unavailable.set(true); return of(null); }),
        )));
    }), takeUntilDestroyed()).subscribe(items => {
      this.loading.set(false);
      if (items) {
        const arrivals = items.filter(item => !this.seen.has(item.id));
        if (this.initialized && arrivals.length) {
          this.sound.play();
          const latest = arrivals[0];
          this.toast.info(arrivals.length === 1
            ? (latest.orderNo ? `Order #${latest.orderNo} has been placed.` : 'A new order has been placed.')
            : `${arrivals.length} new orders have been placed.`, 'New order received', {
              positionClass: 'toast-top-right', timeOut: 6500, closeButton: true,
              progressBar: true, onActivateTick: true,
            });
        }
        items.forEach(item => this.seen.add(item.id));
        this.seen = new Set([...this.seen].slice(-200));
        this.initialized = true;
        this.items.set(items); this.unavailable.set(false);
      }
    });
  }

  isUnread(id: string): boolean { return !this.read().includes(id); }
  markRead(id: string): void { this.saveRead([...new Set([...this.read(), id])].slice(-200)); }
  markAllRead(): void { this.saveRead([...new Set([...this.read(), ...this.items().map(item => item.id)])].slice(-200)); }
  private loadRead(): string[] {
    try { const value: unknown = JSON.parse(localStorage.getItem(this.storageKey) || '[]'); return Array.isArray(value) ? value.filter(id => typeof id === 'string').slice(-200) : []; }
    catch { return []; }
  }
  private saveRead(ids: string[]): void {
    this.read.set(ids);
    try { if (this.storageKey) localStorage.setItem(this.storageKey, JSON.stringify(ids)); } catch { /* Works in memory when storage is unavailable. */ }
  }
}
