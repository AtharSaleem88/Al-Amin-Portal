import { CommonModule, DecimalPipe } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, ElementRef, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import type { ChartOptions } from '@common/apexchart.model';
import { NgbDropdownModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Branch, RAINBOW_BRANCHES } from './data';
import { MASTER_CATEGORIES } from '../category/data';
import { RAINBOW_ORDERS, RainbowOrder } from '../orders/data';
import { AuthenticationService } from '@core/auth/auth.service';
import { OrdersWorkflowService } from '@core/services/orders-workflow.service';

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
    NgbTooltipModule,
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
        border-color: #F89C24;
        background: #FBFAFC;
      }

      &:focus-within {
        border-color: #53174D;
        box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.1);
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
        border-color: #F89C24;
      }

      &:focus, &.show {
        background: #ffffff;
        border-color: #53174D;
        box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.1);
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

  authService = inject(AuthenticationService);
  currentUser = this.authService.user;
  ordersWorkflowService = inject(OrdersWorkflowService);

  priorityStats = {
    urgentOrders: 18,
    standardOrders: 124,
    scheduledOrders: 64,
    flaggedExceptions: 4,
    p1Critical: 18,
    p2High: 42,
    p3Standard: 124,
    p4Scheduled: 64,
    pickComplianceRate: 94.2
  };


  branches: Branch[] = RAINBOW_BRANCHES;
  selectedBranchId: string = 'all';

  // Date Filter State
  selectedDatePreset: 'today' | 'yesterday' | '7days' | '30days' | 'this_month' | 'custom' = 'today';
  startDate: string = '2026-10-16';
  endDate: string = '2026-10-16';
  displayDateLabel: string = 'Today (16/Oct/2026)';

  // Chart Timeline State
  selectedChartPeriod: 'Day' | 'Month' | 'Year' = 'Day';

  // Catalog Stats (Prominently requested by user)
  catalogStats = {
    totalCategories: MASTER_CATEGORIES.length,
    activeCategories: MASTER_CATEGORIES.filter(c => c.status === 'Active').length,
    totalSubCategories: MASTER_CATEGORIES.reduce((acc, cat) => acc + (cat.subCategoryCount || 0), 0),
    totalProducts: MASTER_CATEGORIES.reduce((acc, cat) => acc + (cat.totalProducts || 0), 0),
    branchAvailableProducts: 3120,
    inStockProducts: 3280,
    lowStockProducts: 165
  };

  // Operational KPI Stats
  kpiStats = {
    orders: 248,
    sales: 842500,
    salesGrowth: '+8.4%',
    avgOrderValue: 3397,
    fulfillmentRate: '98.4%',
    activeRiders: 46
  };

  // Operational Exceptions & Customer Health
  exceptionStats = {
    newCustomers: 68,
    newCustomerGrowth: '+14.2%',
    repeatRate: '74.2%',
    rejectedOrders: 24,
    rejectedRate: '1.8%',
    rejectedTopReason: 'Out of Stock (14)',
    cancelledOrders: 18,
    cancelledRate: '1.2%',
    cancelledTopReason: 'Customer Change / Delay',
    avgDispatchMinutes: '22 mins'
  };

  // Abandoned Cart Metrics Console
  abandonedStats = {
    totalCarts: 317,
    convertedCarts: 289,
    convertedRate: 91.2,
    abandonedCarts: 28,
    abandonedRate: 8.8,
    totalCartValue: 1372283,
    convertedValue: 1325430,
    abandonedValue: 46853
  };

  // Channel & Payment Breakdowns
  deviceStats = [
    { name: 'Android App', percentage: 70.4, count: 175, color: '#F89C24', icon: 'solar:smartphone-linear' },
    { name: 'iOS App', percentage: 18.2, count: 45, color: '#53174D', icon: 'solar:iphone-linear' },
    { name: 'Web Portal', percentage: 11.4, count: 28, color: '#836999', icon: 'solar:laptop-minimalistic-linear' }
  ];

  paymentStats = [
    { name: 'Cash on Delivery (COD)', percentage: 57.4, amount: 483595, color: '#53174D', badge: 'Standard' },
    { name: 'Card on Delivery', percentage: 28.2, amount: 237585, color: '#F89C24', badge: 'POS Rider' },
    { name: 'Online Paid (Card / JazzCash)', percentage: 14.4, amount: 121320, color: '#9F85BD', badge: 'Pre-Paid' }
  ];

  // Fulfillment Breakdown
  fulfillmentStats = [
    { label: 'Delivered', count: 178, percentage: 72, color: '#9F85BD' },
    { label: 'Out for Delivery', count: 45, percentage: 18, color: '#F89C24' },
    { label: 'Packing & Dispatch', count: 20, percentage: 8, color: '#F89C24' },
    { label: 'Cancelled / Returned', count: 5, percentage: 2, color: '#53174D' }
  ];

  // Top Performing Departments
  topCategories = [
    { name: 'Dairy, Bread & Eggs', sales: 235900, percentage: 28, items: 342, icon: 'solar:cup-linear' },
    { name: 'Fruits & Vegetables', sales: 185350, percentage: 22, items: 295, icon: 'solar:apple-linear' },
    { name: 'Atta, Rice & Staples', sales: 151650, percentage: 18, items: 175, icon: 'solar:shop-linear' },
    { name: 'Chicken, Meat & Fish', sales: 134800, percentage: 16, items: 130, icon: 'solar:bone-linear' },
    { name: 'Snacks & Munchies', sales: 134800, percentage: 16, items: 260, icon: 'solar:box-minimalistic-linear' }
  ];

  // Recent Live Store Orders
  recentOrders: RainbowOrder[] = RAINBOW_ORDERS.slice(0, 6);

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
    this.applyBranchScoping(this.authService.user);

    this.authService.currentUser$.subscribe((user: any) => {
      this.currentUser = user;
      this.applyBranchScoping(user);
    });

    this.ordersWorkflowService.orders$.subscribe(() => {
      this.updateStats();
    });

    this.updateStats();
    this.initAllCharts();
  }

  applyBranchScoping(user: any) {
    if (user?.role === 'Branch Manager') {
      this.selectedBranchId = user.branchCode || 'VAL-01';
      this.updateStats();
      this.initAllCharts();
    } else {
      if (!this.selectedBranchId || this.isBranchLocked) {
        this.selectedBranchId = 'all';
        this.updateStats();
        this.initAllCharts();
      }
    }
  }

  get isBranchLocked(): boolean {
    return false;
  }

  get currentBranchDisplayName(): string {
    if (this.isBranchLocked) {
      return this.currentUser?.branchName || 'Rainbow Cash & Carry - Valencia Branch';
    }
    const found = this.branches.find(b => b.id === this.selectedBranchId);
    return found ? found.name : 'All Branches (Consolidated 10 Superstores)';
  }

  get currentSelectedBranch(): Branch {
    if (this.isBranchLocked) {
      return {
        id: this.selectedBranchId,
        name: this.currentUser?.branchName || 'Rainbow Cash & Carry - Valencia Branch',
        city: 'Karachi',
        address: 'Assigned Outlet',
        activeOrders: 34
      };
    }
    return this.branches.find(b => b.id === this.selectedBranchId) || this.branches[0];
  }

  selectBranch(branchId: string): void {
    if (this.isBranchLocked) return;
    this.selectedBranchId = branchId;
    this.onBranchChange();
  }

  onBranchChange(): void {
    this.updateStats();
    this.initAllCharts();
  }

  setDatePreset(preset: 'today' | 'yesterday' | '7days' | '30days' | 'this_month' | 'custom'): void {
    this.selectedDatePreset = preset;
    if (preset === 'today') {
      this.startDate = '2026-10-16';
      this.endDate = '2026-10-16';
      this.displayDateLabel = 'Today (16/Oct/2026)';
    } else if (preset === 'yesterday') {
      this.startDate = '2026-10-15';
      this.endDate = '2026-10-15';
      this.displayDateLabel = 'Yesterday (15/Oct/2026)';
    } else if (preset === '7days') {
      this.startDate = '2026-10-10';
      this.endDate = '2026-10-16';
      this.displayDateLabel = 'Last 7 Days (10/Oct - 16/Oct)';
    } else if (preset === '30days') {
      this.startDate = '2026-09-17';
      this.endDate = '2026-10-16';
      this.displayDateLabel = 'Last 30 Days';
    } else if (preset === 'this_month') {
      this.startDate = '2026-10-01';
      this.endDate = '2026-10-16';
      this.displayDateLabel = 'This Month (October 2026)';
    }


    this.updateStats();
    this.initAllCharts();
  }

  onCustomDateChange(): void {
    this.selectedDatePreset = 'custom';
    this.displayDateLabel = `${this.startDate} to ${this.endDate}`;
    this.updateStats();
    this.initAllCharts();
  }

  setChartPeriod(period: 'Day' | 'Month' | 'Year'): void {
    this.selectedChartPeriod = period;
    this.initPerformanceChart();
  }

  updateStats(): void {
    const isSingleBranch = this.selectedBranchId !== 'all';
    const branchMultiplier = isSingleBranch ? 0.14 : 1.0;

    // Time Multiplier according to selected Date preset
    let dateMultiplier = 1.0;
    if (this.selectedDatePreset === 'yesterday') dateMultiplier = 0.95;
    else if (this.selectedDatePreset === '7days') dateMultiplier = 6.85;
    else if (this.selectedDatePreset === '30days') dateMultiplier = 29.5;
    else if (this.selectedDatePreset === 'this_month') dateMultiplier = 15.6;
    else if (this.selectedDatePreset === 'custom') dateMultiplier = 3.2;

    const baseOrders = Math.round(248 * branchMultiplier * dateMultiplier);
    this.kpiStats.orders = baseOrders;
    this.kpiStats.sales = Math.round(842500 * branchMultiplier * dateMultiplier);
    this.kpiStats.avgOrderValue = isSingleBranch ? 3210 : 3397;
    this.kpiStats.activeRiders = isSingleBranch ? 8 : 46;

    // Exception Stats
    this.exceptionStats.newCustomers = Math.round(68 * branchMultiplier * (dateMultiplier > 1 ? dateMultiplier * 0.8 : dateMultiplier));
    this.exceptionStats.rejectedOrders = Math.round(24 * branchMultiplier * dateMultiplier);
    this.exceptionStats.cancelledOrders = Math.round(18 * branchMultiplier * dateMultiplier);

    // Abandoned Cart Stats
    const baseCarts = Math.round(317 * branchMultiplier * dateMultiplier);
    const converted = Math.round(baseCarts * 0.912);
    const abandoned = Math.max(1, baseCarts - converted);
    this.abandonedStats.totalCarts = baseCarts;
    this.abandonedStats.convertedCarts = converted;
    this.abandonedStats.abandonedCarts = abandoned;
    this.abandonedStats.convertedRate = 91.2;
    this.abandonedStats.abandonedRate = 8.8;
    this.abandonedStats.totalCartValue = Math.round(1372283 * branchMultiplier * dateMultiplier);
    this.abandonedStats.convertedValue = Math.round(1325430 * branchMultiplier * dateMultiplier);
    this.abandonedStats.abandonedValue = Math.round(46853 * branchMultiplier * dateMultiplier);

    // Catalog stock adjustment for single branch
    this.catalogStats.branchAvailableProducts = isSingleBranch ? Math.round(3445 * 0.88) : 3445;

    // Filter recent orders
    const activeOrdersList = this.ordersWorkflowService.getScopedOrders(this.currentUser);
    const scopedBranchOrders = (isSingleBranch)
      ? activeOrdersList.filter(o => o.branchCode === this.selectedBranchId || o.branch.includes(this.selectedBranchId))
      : activeOrdersList;

    this.priorityStats.urgentOrders = scopedBranchOrders.filter(o => o.urgency === 'Urgent' || o.priorityTier === 'P1' || o.priorityTier === 'P2').length;
    this.priorityStats.standardOrders = scopedBranchOrders.filter(o => o.urgency === 'Standard' || (!o.urgency && o.priorityTier === 'P3')).length;
    this.priorityStats.scheduledOrders = scopedBranchOrders.filter(o => o.urgency === 'Scheduled' || o.priorityTier === 'P4').length;
    this.priorityStats.flaggedExceptions = scopedBranchOrders.filter(o => o.hasException).length;
    this.priorityStats.p1Critical = this.priorityStats.urgentOrders;
    this.priorityStats.p3Standard = this.priorityStats.standardOrders;
    this.priorityStats.p4Scheduled = this.priorityStats.scheduledOrders;

    if (isSingleBranch) {
      const branchObj = this.branches.find(b => b.id === this.selectedBranchId);
      const nameMatch = branchObj ? branchObj.name : '';
      const matched = activeOrdersList.filter(o => o.branch.toLowerCase().includes(nameMatch.toLowerCase()) || o.branchCode === this.selectedBranchId);
      this.recentOrders = matched.length >= 3 ? matched.slice(0, 6) : activeOrdersList.slice(0, 6);
    } else {
      this.recentOrders = activeOrdersList.slice(0, 6);
    }
  }

  initAllCharts(): void {
    this.initPerformanceChart();
    this.initHeatMapChart();
    this.initDeviceChart();
    this.initPaymentChart();
  }

  initPerformanceChart(): void {
    const isSingle = this.selectedBranchId !== 'all';
    const factor = isSingle ? 0.15 : 1.0;

    let categories: string[];
    let revenueData: number[];
    let ordersData: number[];

    if (this.selectedChartPeriod === 'Day') {
      categories = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];
      revenueData = [620000, 580000, 710000, 680000, 640000, 790000, 842500].map(v => Math.round(v * factor));
      ordersData = [195, 180, 225, 210, 205, 235, 248].map(v => Math.round(v * factor));
    } else if (this.selectedChartPeriod === 'Month') {
      categories = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      revenueData = [5400000, 5850000, 6100000, 6450000].map(v => Math.round(v * factor));
      ordersData = [1620, 1740, 1810, 1920].map(v => Math.round(v * factor));
    } else {
      categories = ['August', 'September', 'October'];
      revenueData = [22400000, 23800000, 24850000].map(v => Math.round(v * factor));
      ordersData = [6800, 7150, 7420].map(v => Math.round(v * factor));
    }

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
    const isSingle = this.selectedBranchId !== 'all';
    const factor = isSingle ? 0.25 : 1.0;

    const scale = (val: number) => Math.max(2, Math.round(val * factor));

    this.heatMapChart = {
      series: [
        { name: 'Sun', data: [ { x: '8 AM', y: scale(14) }, { x: '11 AM', y: scale(38) }, { x: '2 PM', y: scale(52) }, { x: '5 PM', y: scale(68) }, { x: '8 PM', y: scale(84) }, { x: '10 PM', y: scale(45) } ] },
        { name: 'Sat', data: [ { x: '8 AM', y: scale(18) }, { x: '11 AM', y: scale(44) }, { x: '2 PM', y: scale(58) }, { x: '5 PM', y: scale(76) }, { x: '8 PM', y: scale(92) }, { x: '10 PM', y: scale(54) } ] },
        { name: 'Fri', data: [ { x: '8 AM', y: scale(16) }, { x: '11 AM', y: scale(42) }, { x: '2 PM', y: scale(65) }, { x: '5 PM', y: scale(86) }, { x: '8 PM', y: scale(96) }, { x: '10 PM', y: scale(50) } ] },
        { name: 'Thu', data: [ { x: '8 AM', y: scale(11) }, { x: '11 AM', y: scale(29) }, { x: '2 PM', y: scale(44) }, { x: '5 PM', y: scale(60) }, { x: '8 PM', y: scale(72) }, { x: '10 PM', y: scale(36) } ] },
        { name: 'Wed', data: [ { x: '8 AM', y: scale(12) }, { x: '11 AM', y: scale(26) }, { x: '2 PM', y: scale(40) }, { x: '5 PM', y: scale(54) }, { x: '8 PM', y: scale(66) }, { x: '10 PM', y: scale(32) } ] },
        { name: 'Tue', data: [ { x: '8 AM', y: scale(10) }, { x: '11 AM', y: scale(25) }, { x: '2 PM', y: scale(38) }, { x: '5 PM', y: scale(50) }, { x: '8 PM', y: scale(62) }, { x: '10 PM', y: scale(28) } ] },
        { name: 'Mon', data: [ { x: '8 AM', y: scale(15) }, { x: '11 AM', y: scale(32) }, { x: '2 PM', y: scale(46) }, { x: '5 PM', y: scale(62) }, { x: '8 PM', y: scale(74) }, { x: '10 PM', y: scale(38) } ] },
      ],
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
              { from: 76, to: 100, color: '#53174D', name: 'Peak Rush (76+)' }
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
        y: { formatter: (val: number) => `${val} Orders / hr` }
      }
    };
  }

  initDeviceChart(): void {
    this.deviceChart = {
      series: [70.4, 18.2, 11.4],
      chart: {
        height: 180,
        type: 'donut',
        toolbar: { show: false }
      },
      labels: ['Android App', 'iOS App', 'Web Browser'],
      colors: ['#F89C24', '#53174D', '#AE98C8'],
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
                label: 'Mobile',
                formatter: () => '88.6%',
                color: '#F89C24',
                fontSize: '14px',
                fontWeight: 700
              }
            }
          }
        }
      },
      tooltip: {
        y: { formatter: (val: number) => `${val}% of Total Orders` }
      }
    };
  }

  initPaymentChart(): void {
    this.paymentChart = {
      series: [57.4, 28.2, 14.4],
      chart: {
        height: 180,
        type: 'donut',
        toolbar: { show: false }
      },
      labels: ['Cash on Delivery', 'Card on Delivery', 'Online Pre-Paid'],
      colors: ['#53174D', '#F89C24', '#9F85BD'],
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
                label: 'COD Share',
                formatter: () => '57.4%',
                color: '#53174D',
                fontSize: '14px',
                fontWeight: 700
              }
            }
          }
        }
      },
      tooltip: {
        y: { formatter: (val: number) => `${val}%` }
      }
    };
  }

  refreshStats(): void {
    this.isRefreshing = true;
    this.updateStats();
    this.initAllCharts();
    setTimeout(() => {
      this.isRefreshing = false;
    }, 600);
  }

  getSelectedBranchShortName(): string {
    const branch = this.branches.find(b => b.id === this.selectedBranchId);
    return branch ? branch.name.replace(/^Branch \d+ - /, '') : 'All Stores';
  }
}

export { DashboardComponent as Dashboard };
