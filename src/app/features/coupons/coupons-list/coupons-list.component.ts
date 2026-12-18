import { showFeedback } from '@shared/utils/save-alert';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription, finalize, switchMap, timer } from 'rxjs';
import { Coupon, CouponApi, CouponSummary } from '@data/coupons/coupon.api';
import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { confirmAction } from '@shared/utils/confirmation';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, TemplateRef, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbDropdownModule, NgbModal, NgbModalRef, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { CouponMetricsComponent } from './components/coupon-metrics/coupon-metrics.component';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'app-coupons-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DecimalPipe,
    NgbDropdownModule,
    NgbPaginationModule,
    NgbModalModule,
    NgbTooltipModule,
    CouponMetricsComponent,
    ThemedNativeSelectDirective
  ],
  templateUrl: './coupons-list.component.html',
  styleUrl: './coupons-list.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CouponsListComponent implements OnInit {
  private readonly api = inject(CouponApi);
  private readonly destroy = inject(DestroyRef);
  private listRequest?: Subscription;
  private activeModalRef?: NgbModalRef;
  readonly expandedRowIds = new Set<string>();

  paginatedCoupons: Coupon[] = [];
  counts: CouponSummary = { all: 0, active: 0, scheduled: 0, expired: 0, paused: 0, totalRedemptions: null, totalSavings: null };
  total = 0;
  currentPage = 1;
  pageSize = 8;
  searchTerm = '';
  selectedStatus = 'all';
  selectedDiscountType = 'all';
  selectedSegment = 'all';

  loading = false;
  busy = false;
  loadError = '';
  actionError = '';
  formError = '';
  isEditing = false;
  formCoupon: Partial<Coupon> = {};
  copiedCode: string | null = null;

  constructor(private modalService: NgbModal) {}

  ngOnInit(): void { this.onPageChange(1); }

  get currentEndIndex(): number { return Math.min(this.currentPage * this.pageSize, this.total); }

  toggleRowExpand(id: string): void {
    if (this.expandedRowIds.has(id)) this.expandedRowIds.delete(id);
    else this.expandedRowIds.add(id);
  }

  isRowExpanded(id: string): boolean { return this.expandedRowIds.has(id); }

  setStatusTab(status: string): void { this.selectedStatus = status; this.onPageChange(1); }
  onSearchChange(): void { this.onPageChange(1, 300); }
  clearSearch(): void { this.searchTerm = ''; this.onPageChange(1); }
  onPageSizeChange(size: number): void { this.pageSize = Number(size); this.onPageChange(1); }

  resetFilters(): void {
    this.selectedStatus = this.selectedDiscountType = this.selectedSegment = 'all';
    this.clearSearch();
  }

  onPageChange(page: number, delay = 0): void {
    this.listRequest?.unsubscribe();
    this.currentPage = page;
    this.loading = true;
    this.loadError = '';
    this.expandedRowIds.clear();
    const query = { search: this.searchTerm.trim(), status: this.selectedStatus, discountType: this.selectedDiscountType,
      segment: this.selectedSegment, page, pageSize: this.pageSize };

    this.listRequest = timer(delay).pipe(
      switchMap(() => this.api.list(query)),
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: result => {
        this.paginatedCoupons = result.data;
        this.total = result.total;
        this.counts = result.summary;
        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > lastPage) {
          queueMicrotask(() => {
            if (!this.destroy.destroyed && this.currentPage === page) this.onPageChange(lastPage);
          });
        }
      },
      error: () => {
        this.paginatedCoupons = [];
        this.total = 0;
        this.loadError = 'Could not load coupons. Reset filters to retry.';
      },
    });
  }

  async copyCode(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.copiedCode = code;
      showFeedback('Coupon code copied.');
      setTimeout(() => { if (this.copiedCode === code) this.copiedCode = null; }, 2500);
    } catch {
      this.actionError = 'Could not copy the coupon code.';
      showFeedback(this.actionError, 'error');
    }
  }

  generateRandomCode(): void {
    this.formCoupon.code = 'SAVE' + crypto.randomUUID().slice(0, 8).toUpperCase();
  }

  openCreateModal(content: TemplateRef<unknown>): void {
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' });
    this.isEditing = false;
    this.formCoupon = {
      code: '', discountType: 'percentage', discountValue: 15, maxDiscountCap: null, minCartValue: 0,
      customerSegment: 'All Customers', usageLimitTotal: null, usageLimitPerCustomer: 1,
      startDate: date.format(Date.now()), endDate: date.format(Date.now() + 30 * 86400000),
    };
    this.openModal(content);
  }

  openEditModal(coupon: Coupon, content: TemplateRef<unknown>): void {
    this.isEditing = true;
    this.formCoupon = { ...coupon };
    this.openModal(content);
  }

  private openModal(content: TemplateRef<unknown>): void {
    this.formError = '';
    this.activeModalRef = this.modalService.open(content, {
      size: 'lg',
      centered: true,
      scrollable: true,
      backdrop: 'static',
      windowClass: 'coupon-modal-window',
      beforeDismiss: () => !this.busy,
    });
  }

  onDiscountTypeChange(type: Coupon['discountType']): void {
    this.formError = '';
    if (type === 'free_delivery') {
      this.formCoupon.discountValue = 0;
      this.formCoupon.maxDiscountCap = null;
      return;
    }
    if (type === 'fixed_amount') {
      this.formCoupon.maxDiscountCap = null;
    }
    if (!this.formCoupon.discountValue || this.formCoupon.discountValue <= 0) {
      this.formCoupon.discountValue = type === 'percentage' ? 15 : undefined;
    }
  }

  private parseOptionalNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  }

  saveCoupon(): void {
    if (this.busy) return;
    const form = this.formCoupon;
    const code = form.code?.trim().toUpperCase();
    const { discountType, customerSegment } = form;
    const startDate = form.startDate || null;
    const endDate = form.endDate || null;
    const discountValue = discountType === 'free_delivery'
      ? 0
      : (form.discountValue === null || form.discountValue === undefined || String(form.discountValue) === '' ? Number.NaN : Number(form.discountValue));
    const minCartValue = form.minCartValue === null || form.minCartValue === undefined || String(form.minCartValue) === '' ? 0 : Number(form.minCartValue);
    const maxDiscountCap = discountType === 'percentage' ? this.parseOptionalNumber(form.maxDiscountCap) : null;
    const usageLimitTotal = this.parseOptionalNumber(form.usageLimitTotal);
    const usageLimitPerCustomer = this.parseOptionalNumber(form.usageLimitPerCustomer);
    const invalidLimits = [usageLimitTotal, usageLimitPerCustomer].some(limit =>
      limit !== null && (!Number.isInteger(limit) || limit < 1 || limit > 2_147_483_647));

    if (!code || !/^[A-Z0-9_-]{1,150}$/.test(code) || !discountType || !customerSegment ||
        !Number.isFinite(discountValue) || (discountType !== 'free_delivery' && discountValue <= 0) ||
        (discountType === 'percentage' && discountValue > 100) ||
        !Number.isFinite(minCartValue) || minCartValue < 0 ||
        (maxDiscountCap !== null && (!Number.isFinite(maxDiscountCap) || maxDiscountCap <= 0)) ||
        invalidLimits || (usageLimitTotal !== null && usageLimitPerCustomer !== null && usageLimitPerCustomer > usageLimitTotal) ||
        (startDate && endDate && endDate < startDate)) {
      const message = 'Enter a code using letters, digits, hyphens or underscores, a valid discount, valid usage limits, and a valid date range.';
      this.formError = message;
      void showSaveValidation(message);
      return;
    }

    this.busy = true;
    this.formError = '';
    const request: Observable<unknown> = this.api.save({ code, discountType, discountValue, customerSegment,
      startDate, endDate, minCartValue, maxDiscountCap, usageLimitTotal, usageLimitPerCustomer }, form.id);
    request.pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
      next: () => {
        this.activeModalRef?.close();
        this.onPageChange(form.id ? this.currentPage : 1);
        void showSaveSuccess('Coupon saved.');
      },
      error: error => {
        this.formError = error.error?.title || error.error?.message || 'Could not save the coupon.';
        showFeedback(this.formError, 'error');
      },
    });
  }

  async deleteCoupon(coupon: Coupon): Promise<void> {
    if (this.busy || !await confirmAction('Retire coupon "' + coupon.code + '"?', 'Retire this coupon?', 'Retire') ||
        this.destroy.destroyed || this.busy) return;
    this.busy = true;
    this.actionError = '';
    this.api.delete(coupon.id).pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
      next: () => { showFeedback('Coupon retired.'); this.onPageChange(this.currentPage); },
      error: error => {
        this.actionError = error.error?.title || 'Could not retire the coupon.';
        showFeedback(this.actionError, 'error');
      },
    });
  }

  getUsagePercent(used: number, total: number | null): number {
    return total ? Math.min(100, Math.round(used / total * 100)) : 0;
  }
}

export { CouponsListComponent as CouponsList };
