import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, combineLatest, distinctUntilChanged, finalize, map, of, startWith, switchMap } from 'rxjs';
import { AuthenticationService } from '@core/auth/auth.service';
import { OrderApi, OrderStatus, type OrderSummary } from '@data/orders/order.api';

type OrderState =
  | { status: 'unavailable' | 'idle' | 'loading' | 'error' }
  | { status: 'ready'; order: OrderSummary };

@Component({
  selector: 'app-order-lookup',
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-lookup.component.html',
})
export class OrderLookupComponent {
  private readonly api = inject(OrderApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  private readonly reload = new Subject<void>();
  readonly admin = inject(AuthenticationService).user?.role === 'Admin';
  readonly number = new FormControl('', { nonNullable: true });
  readonly mutationMessage = signal('');
  readonly saving = signal(false);
  readonly statuses: Record<OrderStatus, string> = {
    [OrderStatus.Received]: 'Received',
    [OrderStatus.Accepted]: 'Accepted',
    [OrderStatus.AssignedToRider]: 'Assigned to rider',
    [OrderStatus.Completed]: 'Completed',
    [OrderStatus.Cancelled]: 'Cancelled',
    [OrderStatus.Modified]: 'Modified',
  };
  readonly received = OrderStatus.Received;

  private readonly requestedNumber = this.route.queryParamMap.pipe(
    map(params => params.get('order')?.trim() ?? ''),
    distinctUntilChanged(),
  );
  readonly state = toSignal(combineLatest([this.requestedNumber, this.reload.pipe(startWith(undefined))]).pipe(
    switchMap(([number]) => {
      if (!this.admin) return of<OrderState>({ status: 'unavailable' });
      if (!number) return of<OrderState>({ status: 'idle' });
      return this.api.byOrderNumber(number).pipe(
        map((order): OrderState => ({ status: 'ready', order })),
        startWith<OrderState>({ status: 'loading' }),
        catchError(() => of<OrderState>({ status: 'error' })),
      );
    }),
  ));

  constructor() {
    this.requestedNumber.pipe(takeUntilDestroyed()).subscribe(number => {
      this.number.setValue(number);
      this.mutationMessage.set('');
    });
  }

  lookup(): void {
    if (this.saving()) return;
    const order = this.number.value.trim();
    if (order === (this.route.snapshot.queryParamMap.get('order') ?? '')) {
      this.reload.next();
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { order: order || null },
    });
  }

  accept(order: OrderSummary): void {
    if (this.saving() || order.orderStatus !== OrderStatus.Received || !window.confirm('Accept this order?')) return;
    this.saving.set(true);
    this.mutationMessage.set('');
    this.api.confirm(order.id).pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: () => {
        this.mutationMessage.set('Order accepted.');
        this.reload.next();
      },
      error: () => {
        this.mutationMessage.set('The order could not be accepted. Check its current status.');
        this.reload.next();
      },
    });
  }
}
