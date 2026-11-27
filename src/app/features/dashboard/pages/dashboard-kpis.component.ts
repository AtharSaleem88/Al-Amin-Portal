import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { DashboardApi, type AdminKpis } from '@data/dashboard/dashboard.api';

type DashboardState =
  | { status: 'loading' | 'error' | 'forbidden' }
  | { status: 'ready'; metrics: AdminKpis };

@Component({
  selector: 'app-dashboard-kpis',
  imports: [DecimalPipe, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-kpis.component.html',
})
export class DashboardKpisComponent {
  private readonly api = inject(DashboardApi);
  private readonly submitRange = new Subject<{ start: string; end: string }>();
  private readonly today = new Date().toISOString().slice(0, 10);
  readonly range = inject(FormBuilder).nonNullable.group({
    start: [this.today.slice(0, 8) + '01', Validators.required],
    end: [this.today, Validators.required],
  });

  readonly state = toSignal(this.submitRange.pipe(
    startWith(this.range.getRawValue()),
    switchMap(({ start, end }) => this.api.kpis(start, end).pipe(
      map((metrics): DashboardState => ({ status: 'ready', metrics })),
      startWith<DashboardState>({ status: 'loading' }),
      catchError(error => of<DashboardState>({ status: error.status === 403 ? 'forbidden' : 'error' })),
    )),
  ));

  load(): void {
    const range = this.range.getRawValue();
    if (this.range.valid && range.start <= range.end) this.submitRange.next(range);
  }
}
