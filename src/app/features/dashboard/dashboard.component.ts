import { PortalTooltipModule } from '@shared/ui/portal-tooltip.module';
import { CommonModule, DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, ElementRef, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import type { ChartOptions } from '@common/apexchart.model';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { NgApexchartsModule } from 'ng-apexcharts';
import { EMPTY, Observable, Subject, catchError, expand, finalize, forkJoin, map, of, reduce, switchMap, tap } from 'rxjs';
import { loaderMode } from '@core/http/loader-mode';
import { CategoryApi } from '@data/categories/category.api';
import { ProductApi } from '@data/products/product.api';
import { OrderApi, isRiderAvailable } from '@data/orders/order.api';
import { toConsoleOrder } from '@data/orders/order-console.adapter';
import { PortalOrdersApi, type PortalOrder } from '@data/orders/portal-orders.api';
import {
  addDays, chartStart, orderHeatMap, orderStats, orderTrend, storeHour, storeToday, type DateRange, type OrderShare,
} from '@data/dashboard/order-stats';
import { OrderEventsService } from '@core/services/order-events.service';
import { RainbowOrder } from '../orders/data';

const chartColors = ['#F89C24', '#53174D', '#9F85BD', '#836999', '#D0C4DF'];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    FormsModule,
    RouterModule,
    NgApexchartsModule,
    NgbDropdownModule,
    PortalTooltipModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './dashboard.component.html',
  styles: [`
    .dashboard-layout {
      container-type: inline-size;
    }

    .dashboard-abandoned-metrics,
    .dashboard-chart-row,
    .dashboard-operations-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 1rem;
    }

    .dashboard-cart-metric {
      display: grid;
      align-content: start;
      gap: .25rem;
      min-width: 0;
      padding: .75rem;
      border: 1px solid var(--bs-border-color);
      border-radius: .5rem;
    }

    .dashboard-cart-metric h4 {
      font-variant-numeric: tabular-nums;
      font-size: clamp(1rem, 2.2cqi, 1.25rem) !important;
      overflow-wrap: normal;
    }

    .dashboard-chart-card,
    .dashboard-chart-card apx-chart {
      display: block;
      min-width: 0;
      max-width: 100%;
    }

    .dashboard-donut {
      width: min(100%, 15rem);
      margin-inline: auto;
    }

    .dashboard-breakdown-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: .75rem;
      align-items: baseline;
    }

    .dashboard-breakdown-label {
      display: flex;
      align-items: baseline;
      min-width: 0;
      gap: .5rem;
      overflow-wrap: anywhere;
    }

    .dashboard-breakdown-value {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      align-items: baseline;
      gap: .125rem .375rem;
      text-align: end;
      font-variant-numeric: tabular-nums;
    }

    .dashboard-breakdown-value > * { white-space: nowrap; }

    .heatmap-legend {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: .375rem .75rem;
    }

    @container (min-width: 23rem) {
      .dashboard-abandoned-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }

    @container (min-width: 38rem) {
      .dashboard-abandoned-metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }

    @container (min-width: 55rem) {
      .dashboard-chart-row { grid-template-columns: minmax(0, 3fr) minmax(19rem, 2fr); }
      .dashboard-operations-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dashboard-operations-row > :last-child { grid-column: 1 / -1; }
    }

    @container (min-width: 68rem) {
      .dashboard-operations-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .dashboard-operations-row > :last-child { grid-column: auto; }
    }

    .op-card {
      background: #ffffff;
      border: 1px solid #EBE5F1;
      border-radius: 14px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04), 0 4px 14px rgba(41, 14, 40, 0.02);
      transition: all 0.2s ease-in-out;
    }

    .dashboard-controls {
      display: grid;
      grid-template-columns: minmax(0, 1fr) max-content max-content;
      align-items: center;
      gap: 12px;
      padding: 18px 22px;
      overflow: visible;
      border-color: #EBE5F1;
      box-shadow: 0 8px 30px rgba(66, 19, 62, .045);
    }
    .dashboard-controls-top {
      display: contents;
    }
    .dashboard-branch-section { order: 1; min-width: 0; }
    .dashboard-field-label {
      display: none;
    }
    .dashboard-controls .btn-branch-pill {
      height: 46px;
      width: 100%;
      max-width: none;
      border-color: #E8E1EF;
      background: #fff;
      font-size: 13px;
    }
    .dashboard-controls .btn-branch-pill:hover { border-color: #B49FCB; }
    .dashboard-filter-bar {
      display: contents;
    }
    .dashboard-filter-field { min-width: 0; }
    .dashboard-period-field { order: 2; }
    .dashboard-range-field { order: 3; }
    .dashboard-periods { min-height: 46px; padding: 4px !important; background: #F7F4F9 !important; border: 0 !important; border-radius: 10px !important; }
    .dashboard-periods .period-pill { min-height: 38px; padding: 7px 11px; background: transparent; color: #806596; }
    .dashboard-periods .period-pill.active { background: #fff; color: #53174D; box-shadow: 0 1px 5px rgba(76, 22, 71, .12); }
    .dashboard-controls .date-range-capsule { height: 46px !important; border-color: #E8E1EF !important; border-radius: 10px !important; }
    .dashboard-refresh-top {
      order: 4;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      height: 46px;
      padding: 0 18px;
      white-space: nowrap;
      font-size: 12px;
      font-weight: 650;
      border: 1px solid #E8E1EF;
      border-radius: 10px;
      background: #fff;
      color: #53174D;
    }
    .dashboard-refresh-top:hover { border-color: #53174D; background: #F8F6FA; color: #53174D; }

    .dashboard-filter-bar { min-width: 0; }

    .dashboard-priority-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 1rem;
    }

    .dashboard-priority-item { min-width: 0; }

    .dashboard-priority-item .kpi-card {
      min-width: 0;
      height: 100%;
    }

    .dashboard-priority-item .kpi-card > .d-flex:first-child {
      flex-wrap: wrap;
      gap: 4px 8px;
    }

    @media (max-width: 1399.98px) {
      .dashboard-priority-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .dashboard-controls { grid-template-columns: minmax(0, 1fr) max-content; }
      .dashboard-branch-section { max-width: none; }
    }

    @media (max-width: 767.98px) {
      .dashboard-priority-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dashboard-filter-bar > * { max-width: 100%; }
      .dashboard-periods { flex-wrap: wrap; }
      .btn-branch-pill { width: 100%; max-width: 100%; }
      .branch-dropdown-menu { min-width: 0; max-width: min(420px, calc(100vw - 48px)); }
      .dashboard-controls { padding: 16px; }
      .dashboard-controls { grid-template-columns: minmax(0, 1fr); }
      .dashboard-branch-section { max-width: none; }
    }

    @media (max-width: 575.98px) {
      .dashboard-controls { display: grid; grid-template-columns: minmax(0, 1fr); }
      .dashboard-refresh-top { width: 100%; }
      .dashboard-filter-bar { display: contents !important; }
      .dashboard-period-field, .dashboard-range-field { min-width: 0; width: 100%; }
      .dashboard-periods {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        width: 100%;
      }
      .dashboard-periods .period-pill { white-space: normal !important; }
      .dashboard-filter-bar .date-range-capsule { min-width: 0; }
    }

    @media (max-width: 399.98px) {
      .dashboard-priority-grid { grid-template-columns: minmax(0, 1fr); }
    }

    .date-range-capsule {
      border: 1px solid #DAD0E6;
      border-radius: 8px;
      height: 38px;
      transition: all 0.15s ease;
      background: #ffffff;
      padding: 0 14px;
      cursor: pointer;

      &:hover {
        border-color: var(--rh-control-border-hover);
        background: #FBFAFC;
      }

      &:focus-within {
        border-color: var(--rh-control-border-active);
        background: #ffffff;
      }

      .date-capsule-icon {
        margin-right: 10px;
        cursor: pointer;
      }

      .date-field-wrap {
        position: relative;
        cursor: pointer;
      }

      .date-arrow-sep {
        padding: 0 10px;
        user-select: none;
      }

      .custom-date-input {
        color: #391E3D;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer !important;
        width: 88px;
        text-align: center;
        letter-spacing: 0.2px;

        &::-webkit-datetime-edit,
        &::-webkit-datetime-edit-fields-wrapper,
        &::-webkit-datetime-edit-text,
        &::-webkit-datetime-edit-month-field,
        &::-webkit-datetime-edit-day-field,
        &::-webkit-datetime-edit-year-field {
          cursor: pointer !important;
        }

        /* Overlay the native indicator invisibly across input so any click opens calendar without duplicate icons */
        &::-webkit-calendar-picker-indicator {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          opacity: 0;
          cursor: pointer !important;
        }
      }
    }

    .refresh-btn {
      border: 1px solid #DAD0E6;
      color: #53174D;
      background: #ffffff;
      font-weight: 600;
      transition: all 0.2s ease;

      &:hover {
        background: #F4F1F7;
        border-color: #53174D;
        color: #53174D;
      }
    }

    .spin-refresh {
      animation: spin 0.6s cubic-bezier(0.4, 0, 0.2, 1);
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .btn-branch-pill {
      background: #FBFAFC;
      border: 1px solid #EBE5F1;
      border-radius: 8px;
      padding: 6px 14px;
      height: 38px;
      max-width: 380px;
      color: #391E3D;
      font-size: 13px;
      font-weight: 600;
      transition: all 0.15s ease;
      cursor: pointer;

      &:hover:not(:disabled) {
        background: #ffffff;
        border-color: var(--rh-control-border-hover);
      }

      &.show {
        background: #ffffff;
        border-color: var(--rh-control-border-hover);
      }

      &:focus-visible {
        border-color: var(--rh-primary);
        box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.16);
      }

      &::after {
        display: none !important;
      }
    }

    .branch-dropdown-menu {
      min-width: 360px;
      max-width: 420px;
      max-height: 400px;
      overflow-y: auto;
      border: 1px solid #EBE5F1;
      border-radius: 12px;
      box-shadow: 0 14px 35px -5px rgba(41, 14, 40, 0.12), 0 8px 12px -6px rgba(41, 14, 40, 0.06);
      padding: 6px;

      .dropdown-item {
        border-radius: 8px;
        padding: 8px 12px;
        transition: all 0.15s ease;
        white-space: normal;

        &:hover {
          background: #F6F3F9;
        }

        &.active-branch {
          background: rgba(83, 23, 77, 0.08);
          color: #53174D;
          font-weight: 600;
        }
      }
    }

    .kpi-card, .kpi-card-link {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      text-decoration: none;
      color: inherit;
      background: #ffffff;
      border: 1px solid #EBE5F1;
      border-radius: 14px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04), 0 4px 14px rgba(41, 14, 40, 0.02);
      min-height: 188px;
      padding: 16px;
      gap: 12px;
      transition: all 0.2s ease-in-out;

      &:hover {
        border-color: #F89C24 !important;
        box-shadow: 0 8px 24px rgba(83, 23, 77, 0.09) !important;
      }
    }

    .dashboard-overview-grid .kpi-card { min-height: 140px; }
    .dashboard-overview-grid .kpi-value { font-variant-numeric: tabular-nums; }

    .kpi-heading {
      gap: 12px;
      min-height: 34px;

      > span { font-size: 11px !important; line-height: 1.5; }
    }

    .kpi-value {
      min-height: 48px;
      align-content: center;
      row-gap: 8px !important;

      h2 {
        font-size: clamp(22px, 1.6vw, 26px) !important;
        line-height: 1.2;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }

      .badge { white-space: nowrap; }
    }

    .kpi-footer {
      margin-top: auto;
      padding-top: 10px;
      min-height: 40px;
      gap: 12px;
      font-size: 11px !important;
      line-height: 1.5;

      > :first-child { min-width: 0; flex: 1 1 auto; }
      > :last-child { flex-shrink: 0; max-width: 60%; }
      > .d-inline-flex { white-space: nowrap; }
    }

    .stat-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .period-pill {
      white-space: nowrap !important;
      flex-shrink: 0;
      font-size: 11.5px;
      padding: 5px 12px;
      border: 1px solid #EBE5F1;
      background: #ffffff;
      color: #836999;
      border-radius: 6px;
      font-weight: 600;
      transition: all 0.15s ease;
      cursor: pointer;

      &.active {
        background: #53174D;
        color: #ffffff;
        border-color: #53174D;
      }

      &:hover:not(.active) {
        color: #53174D;
        background: #FBFAFC;
      }
    }

    .section-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #836999;
    }

    @media (min-width: 768px) {
      .border-end-md {
        border-right: 1px solid #EBE5F1 !important;
      }
    }

    .table-clean th {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: #836999;
      background: #FBFAFC;
      border-bottom: 1px solid #F4F0F7;
      padding: 10px 14px;
    }

    .table-clean td {
      padding: 12px 14px;
      font-size: 13px;
      border-bottom: 1px solid #F6F3F9;
      vertical-align: middle;
    }

    .font-jost {
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
    }
  `]
})
export class DashboardComponent implements OnInit {
  title = 'OPERATIONS DASHBOARD';

  private readonly categories = inject(CategoryApi);
  private readonly products = inject(ProductApi);
  private readonly orderApi = inject(OrderApi);
  private readonly ordersApi = inject(PortalOrdersApi);
  private readonly events = inject(OrderEventsService);
  private readonly destroy = inject(DestroyRef);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly load = new Subject<boolean>();

  // Every order from `loadedFrom` until now; null until the first load succeeds.
  private orders: PortalOrder[] | null = null;
  private loadedFrom = '';

  // Date Filter State
  selectedDatePreset: 'today' | 'yesterday' | '7days' | '30days' | 'this_month' | 'custom' = 'today';
  startDate = storeToday();
  endDate = storeToday();
  displayDateLabel = 'Today';

  // Chart Timeline State
  selectedChartPeriod: 'Day' | 'Month' | 'Year' = 'Day';

  // A null value has not loaded or has no backend source, and shows as a dash.
  catalogStats = {
    totalProducts: null as number | null,
    totalCategories: null as number | null,
    totalSubCategories: null as number | null,
  };
  kpiStats = {
    orders: null as number | null,
    sales: null as number | null,
    fulfillmentRate: null as string | null,
    activeRiders: null as number | null,
  };
  // The backend has a cancelled status but no separate rejected status.
  exceptionStats = {
    newCustomers: null as number | null,
    rejectedOrders: null as number | null,
    cancelledOrders: null as number | null,
  };
  // The backend has no cart analytics endpoint; only the order figures are available.
  abandonedStats = {
    totalCarts: null as number | null,
    convertedCarts: null as number | null,
    convertedRate: null as number | null,
    abandonedCarts: null as number | null,
    abandonedRate: null as number | null,
    totalCartValue: null as number | null,
    convertedValue: null as number | null,
    abandonedValue: null as number | null,
  };
  deviceStats: (OrderShare & { color: string })[] = [];
  paymentStats: (OrderShare & { color: string })[] = [];
  fulfillmentStats: { label: string; count: number; percentage: number; color: string }[] = [];
  recentOrders: (RainbowOrder & { itemCount: number })[] = [];

  isRefreshing = false;

  @ViewChild('startDateInput') startDateInputRef?: ElementRef<HTMLInputElement>;
  @ViewChild('endDateInput') endDateInputRef?: ElementRef<HTMLInputElement>;

  openStartDatePicker(): void {
    try {
      this.startDateInputRef?.nativeElement?.showPicker();
    } catch {
      this.startDateInputRef?.nativeElement?.focus();
    }
  }

  openEndDatePicker(): void {
    try {
      this.endDateInputRef?.nativeElement?.showPicker();
    } catch {
      this.endDateInputRef?.nativeElement?.focus();
    }
  }

  // Mobile / Small Screen Row Expansion
  expandedRowIds = new Set<string | number>();

  toggleRowExpand(id: string | number): void {
    if (this.expandedRowIds.has(id)) {
      this.expandedRowIds.delete(id);
    } else {
      this.expandedRowIds.add(id);
    }
  }

  isRowExpanded(id: string | number): boolean {
    return this.expandedRowIds.has(id);
  }

  // ApexCharts
  performanceChart!: Partial<ChartOptions>;
  heatMapChart!: Partial<ChartOptions>;
  deviceChart!: Partial<ChartOptions>;
  paymentChart!: Partial<ChartOptions>;



  ngOnInit(): void {
    this.showStats();
    this.load.pipe(
      switchMap(full => this.fetch(full).pipe(
        // Reading months of orders can take a while, so the other pages stay within reach.
        loaderMode(this.isRefreshing ? 'corner' : 'none'), finalize(() => { this.isRefreshing = false; }))),
      takeUntilDestroyed(this.destroy),
    ).subscribe(() => {
      this.showStats();
      this.changes.markForCheck();
    });
    // An order event only needs the newest page; older orders are already loaded.
    this.events.changed$.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => {
      if (!this.isRefreshing) this.load.next(this.orders === null);
    });
    this.refreshStats();
  }

  private fetch(full: boolean): Observable<unknown> {
    const from = [this.startDate || storeToday(), chartStart(storeToday())].sort()[0];
    const optional = <T>(request: Observable<T>): Observable<T | null> => request.pipe(catchError(() => of(null)));
    const orders = this.fetchOrders(full ? from : null).pipe(tap(rows => {
      if (full) {
        this.orders = rows;
        this.loadedFrom = from;
      } else {
        const latest = new Map((this.orders ?? []).map(order => [order.id, order]));
        rows.forEach(order => latest.set(order.id, order));
        this.orders = [...latest.values()];
      }
      this.orders.sort((a, b) => (b.orderDate ?? '').localeCompare(a.orderDate ?? ''));
    }));
    const riders = this.orderApi.riders().pipe(tap(rows => {
      this.kpiStats.activeRiders = (rows ?? []).filter(isRiderAvailable).length;
    }));
    if (!full) return forkJoin([optional(orders), optional(riders)]);

    return forkJoin([
      optional(orders),
      optional(riders),
      optional(this.products.listAdmin({ page: 1, pageSize: 1 }).pipe(tap(page => {
        this.catalogStats.totalProducts = page.summary.all;
      }))),
      optional(this.categories.listAdmin({ search: '', status: 'all', sort: 'name_asc', page: 1, pageSize: 1 }).pipe(tap(page => {
        this.catalogStats.totalCategories = page.summary.all;
        this.catalogStats.totalSubCategories = page.summary.totalSubCategories;
      }))),
    ]);
  }

  /** Reads pages back to `from`, or only the newest page when it is null. */
  private fetchOrders(from: string | null): Observable<PortalOrder[]> {
    const request = (page: number) => this.ordersApi.list({ page, pageSize: 100, search: '', status: '' });
    return request(1).pipe(
      expand(page => {
        if (from === null || !page.items.length || page.page * page.pageSize >= page.total) return EMPTY;
        const first = storeHour(page.items[0].orderDate);
        const last = storeHour(page.items[page.items.length - 1].orderDate);
        return last && last <= first && last.slice(0, 10) < from ? EMPTY : request(page.page + 1);
      }),
      map(page => page.items),
      reduce((rows, items) => rows.concat(items), [] as PortalOrder[]),
    );
  }

  setDatePreset(preset: 'today' | 'yesterday' | '7days' | '30days' | 'this_month' | 'custom'): void {
    this.selectedDatePreset = preset;
    const today = storeToday();
    if (preset !== 'custom') {
      this.endDate = preset === 'yesterday' ? addDays(today, -1) : today;
      this.startDate = {
        today, yesterday: addDays(today, -1), '7days': addDays(today, -6), '30days': addDays(today, -29),
        this_month: today.slice(0, 8) + '01',
      }[preset];
    }
    this.onRangeChange();
  }

  onCustomDateChange(): void {
    this.selectedDatePreset = 'custom';
    this.onRangeChange();
  }

  private onRangeChange(): void {
    this.displayDateLabel = `${this.startDate} to ${this.endDate}`;
    if (this.startDate && this.startDate < this.loadedFrom) this.refreshStats();
    else this.showStats();
  }

  setChartPeriod(period: 'Day' | 'Month' | 'Year'): void {
    this.selectedChartPeriod = period;
    this.initPerformanceChart();
  }

  private get range(): DateRange {
    return { start: this.startDate, end: this.endDate };
  }

  private showStats(): void {
    const stats = this.orders && orderStats(this.orders, this.range);
    const percentage = (count: number) => stats?.orders ? Math.round(count / stats.orders * 1000) / 10 : 0;
    this.kpiStats.orders = stats?.orders ?? null;
    this.kpiStats.sales = stats?.sales ?? null;
    this.kpiStats.fulfillmentRate = stats?.orders ? percentage(stats.completed) + '%' : null;
    this.exceptionStats.newCustomers = stats?.newCustomers ?? null;
    this.exceptionStats.cancelledOrders = stats?.cancelled ?? null;
    this.abandonedStats.convertedCarts = stats?.orders ?? null;
    this.abandonedStats.convertedValue = stats?.sales ?? null;
    const colored = (rows: OrderShare[]) => rows.map((row, index) => ({ ...row, color: chartColors[index % chartColors.length] }));
    this.deviceStats = colored(stats?.sources ?? []);
    this.paymentStats = colored(stats?.payments ?? []);
    this.fulfillmentStats = [
      { label: 'Delivered', count: stats?.completed ?? 0, color: '#9F85BD' },
      { label: 'Out for Delivery', count: stats?.dispatched ?? 0, color: '#F89C24' },
      { label: 'Packing & Dispatch', count: stats?.preparing ?? 0, color: '#F89C24' },
      { label: 'Cancelled', count: stats?.cancelled ?? 0, color: '#53174D' },
    ].map(row => ({ ...row, percentage: percentage(row.count) }));
    this.recentOrders = (this.orders ?? []).slice(0, 6).map(order => ({ ...toConsoleOrder(order), itemCount: order.itemCount }));
    this.initAllCharts();
  }

  initAllCharts(): void {
    this.initPerformanceChart();
    this.initHeatMapChart();
    this.initDeviceChart();
    this.initPaymentChart();
  }

  initPerformanceChart(): void {
    const trend = orderTrend(this.orders ?? [], this.selectedChartPeriod, storeToday());
    const categories = trend.map(point => point.label);
    const revenueData = trend.map(point => point.sales);
    const ordersData = trend.map(point => point.orders);

    this.performanceChart = {
      series: [
        {
          name: 'Revenue (PKR)',
          type: 'area',
          data: revenueData
        },
        {
          name: 'Orders',
          type: 'line',
          data: ordersData
        }
      ],
      chart: {
        height: 290,
        type: 'line',
        toolbar: { show: false },
        zoom: { enabled: false },
        fontFamily: 'Poppins, sans-serif'
      },
      stroke: {
        curve: 'smooth',
        width: [2, 2.5]
      },
      fill: {
        type: ['gradient', 'solid'],
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.22,
          opacityTo: 0.02,
          stops: [0, 95, 100]
        }
      },
      colors: ['#53174D', '#F89C24'],
      xaxis: {
        categories: categories,
        labels: { style: { colors: '#836999', fontSize: '11px' } },
        axisBorder: { show: false },
        axisTicks: { show: false }
      },
      yaxis: [
        {
          title: { text: 'Revenue (PKR)', style: { color: '#53174D', fontSize: '11px', fontWeight: 600 } },
          labels: {
            formatter: (val: number) => 'Rs ' + (val >= 1000000 ? (val / 1000000).toFixed(1) + 'M' : (val / 1000).toFixed(0) + 'k'),
            style: { colors: '#836999', fontSize: '11px' }
          }
        },
        {
          opposite: true,
          title: { text: 'Orders', style: { color: '#F89C24', fontSize: '11px', fontWeight: 600 } },
          labels: {
            formatter: (val: number) => val.toLocaleString(),
            style: { colors: '#836999', fontSize: '11px' }
          }
        }
      ],
      grid: { borderColor: '#F6F3F9', strokeDashArray: 3 },
      legend: { position: 'top', horizontalAlign: 'right', fontSize: '12px' },
      responsive: [{
        breakpoint: 360,
        options: {
          xaxis: {
            labels: {
              rotate: -45,
              hideOverlappingLabels: true,
              style: { fontSize: '8px' }
            }
          },
          yaxis: [
            {
              title: { text: 'Revenue (PKR)', offsetX: 18, style: { color: '#53174D', fontSize: '8px', fontWeight: 600 } },
              labels: {
                formatter: (val: number) => 'Rs ' + (val >= 1000000 ? (val / 1000000).toFixed(1) + 'M' : (val / 1000).toFixed(0) + 'k'),
                minWidth: 24,
                maxWidth: 30,
                style: { colors: '#836999', fontSize: '8px' }
              }
            },
            {
              opposite: true,
              title: { text: 'Orders', offsetX: -18, style: { color: '#F89C24', fontSize: '8px', fontWeight: 600 } },
              labels: {
                formatter: (val: number) => val.toLocaleString(),
                minWidth: 12,
                maxWidth: 18,
                style: { colors: '#836999', fontSize: '8px' }
              }
            }
          ],
          grid: { padding: { left: -8, right: -8 } },
          legend: { fontSize: '9px' }
        }
      }]
    };
  }

  initHeatMapChart(): void {
    this.heatMapChart = {
      series: orderHeatMap(this.orders ?? [], this.range),
      chart: {
        height: 290,
        type: 'heatmap',
        toolbar: { show: false },
        fontFamily: 'Poppins, sans-serif'
      },
      legend: { show: false },
      dataLabels: { enabled: false },
      colors: ['#53174D'],
      plotOptions: {
        heatmap: {
          shadeIntensity: 0.65,
          radius: 5,
          colorScale: {
            ranges: [
              { from: 0, to: 20, color: '#F1EEF6', name: 'Low (0-20)' },
              { from: 21, to: 50, color: '#D0C4DF', name: 'Moderate (21-50)' },
              { from: 51, to: 75, color: '#F89C24', name: 'Busy (51-75)' },
              { from: 76, to: 100000, color: '#53174D', name: 'Peak Rush (76+)' }
            ]
          }
        }
      },
      xaxis: {
        type: 'category',
        labels: { style: { colors: '#836999', fontSize: '11px' } }
      },
      yaxis: {
        labels: { style: { colors: '#836999', fontSize: '11px' } }
      },
      grid: { padding: { top: -10, right: 10, bottom: 0 } },
      tooltip: {
        y: { formatter: (val: number) => `${val} Orders` }
      }
    };
  }

  initDeviceChart(): void {
    this.deviceChart = {
      series: this.deviceStats.map(row => row.count),
      chart: {
        height: 180,
        type: 'donut',
        toolbar: { show: false }
      },
      labels: this.deviceStats.map(row => row.name),
      colors: this.deviceStats.map(row => row.color),
      legend: { show: false },
      dataLabels: { enabled: false },
      plotOptions: {
        pie: {
          donut: {
            size: '72%',
            labels: {
              show: true,
              total: {
                show: true,
                label: 'Orders',
                formatter: () => String(this.kpiStats.orders ?? 0),
                color: '#F89C24',
                fontSize: '14px',
                fontWeight: 700
              }
            }
          }
        }
      },
      tooltip: {
        y: { formatter: (val: number) => `${val} orders` }
      }
    };
  }

  initPaymentChart(): void {
    this.paymentChart = {
      series: this.paymentStats.map(row => row.count),
      chart: {
        height: 180,
        type: 'donut',
        toolbar: { show: false }
      },
      labels: this.paymentStats.map(row => row.name),
      colors: this.paymentStats.map(row => row.color),
      legend: { show: false },
      dataLabels: { enabled: false },
      plotOptions: {
        pie: {
          donut: {
            size: '72%',
            labels: {
              show: true,
              total: {
                show: true,
                label: 'Orders',
                formatter: () => String(this.kpiStats.orders ?? 0),
                color: '#53174D',
                fontSize: '14px',
                fontWeight: 700
              }
            }
          }
        }
      },
      tooltip: {
        y: { formatter: (val: number) => `${val} orders` }
      }
    };
  }

  refreshStats(): void {
    this.isRefreshing = true;
    this.load.next(true);
  }
}

export { DashboardComponent as Dashboard };
