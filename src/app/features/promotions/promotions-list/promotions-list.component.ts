import { IfAllowedDirective } from '@core/directive/if-allowed.directive';
import { PortalTooltipModule } from '@shared/ui/portal-tooltip.module';
import { showFeedback } from '@shared/utils/save-alert';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, Subscription, catchError, finalize, map, merge, of, switchMap, timer } from 'rxjs';
import { loaderMode } from '@core/http/loader-mode';
import { Promotion, PromotionApi, PromotionCounts, PromotionProduct, PromotionSave, PromotionTarget, PromotionTargets } from '@data/promotions/promotion.api';
import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { ExcelImportCardComponent } from '@shared/ui/excel-import-card/excel-import-card.component';
import { confirmAction } from '@shared/utils/confirmation';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, TemplateRef, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbDropdownModule, NgbModal, NgbModalRef, NgbModalModule, NgbPaginationModule, NgbTypeaheadModule, NgbTypeaheadSelectItemEvent } from '@ng-bootstrap/ng-bootstrap';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

const PRICE_DROPS_TITLE = 'Price Drops';

@Component({
  selector: 'app-promotions-list',
  standalone: true,
  imports: [CommonModule, IfAllowedDirective, FormsModule, DecimalPipe, NgbDropdownModule, NgbPaginationModule, NgbModalModule, PortalTooltipModule, NgbTypeaheadModule, ThemedNativeSelectDirective, ExcelImportCardComponent],
  templateUrl: './promotions-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [`
    .font-jost {
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    /* Console Container Card */
    .cat-main-card {
      border: 1px solid #EBE5F1;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04);
      background: #ffffff;
      overflow: hidden;
    }

    /* KPI Metrics Cards */
    .cat-metric-card {
      border: 1px solid #EBE5F1;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04);
      background: #ffffff;
      padding: 16px 18px;
      height: 100%;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 16px rgba(41, 14, 40, 0.08);
        border-color: #DAD0E6;
      }
    }
    .cat-metric-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }

    /* Segmented Controls for Status Tabs */
    .filter-segmented-control {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: #F6F3F9;
      padding: 4px;
      border-radius: 8px;
      border: 1px solid #EBE5F1;
    }
    .segment-btn {
      padding: 5px 12px;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: #836999;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;

      &:hover:not(.active) {
        color: #290E28;
        background: rgba(255, 255, 255, 0.6);
      }

      &.active {
        background: #ffffff;
        color: #53174D;
        box-shadow: 0 1px 3px rgba(41, 14, 40, 0.08);
      }
    }
    .count-pill {
      font-size: 11px;
      padding: 1px 7px;
      border-radius: 10px;
      background: #EBE5F1;
      color: #654A73;
      font-weight: 600;

      .active & {
        background: #F4F1F7;
        color: #53174D;
      }
    }

    /* Scope Pills */
    .scope-pill-btn {
      padding: 5px 11px;
      font-size: 12px;
      font-weight: 600;
      border-radius: 6px;
      border: 1px solid #EBE5F1;
      background: #ffffff;
      color: #836999;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover:not(.active) {
        background: #FBFAFC;
        border-color: #DAD0E6;
        color: #290E28;
      }

      &.active {
        background: #53174D;
        border-color: #53174D;
        color: #ffffff;
      }
    }

    /* Search Box Wrapper */
    .search-box-wrapper {
      position: relative;
      min-width: 250px;
      max-width: 320px;

      .search-icon {
        position: absolute;
        left: 11px;
        top: 50%;
        transform: translateY(-50%);
        color: #AE98C8;
        font-size: 15px;
        pointer-events: none;
      }

      .search-input {
        padding-left: 32px;
        padding-right: 30px;
        height: 34px;
        border-radius: 7px;
        border: 1px solid #DAD0E6;
        font-size: 12.5px;
        color: #290E28;
        background: #ffffff;
        transition: all 0.15s ease;

        &:focus {
          border-color: #53174D;
          box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.1);
        }
      }

      .clear-search-btn {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        border: none;
        background: transparent;
        color: #AE98C8;
        padding: 0;
        cursor: pointer;
        display: flex;
        align-items: center;
        font-size: 14px;

        &:hover {
          color: #654A73;
        }
      }
    }

    /* Secondary Filter Strip */
    .filter-bar-strip {
      background: #FBFAFD;
      border-top: 1px solid #F6F3F9;
      padding: 10px 16px;
    }
    .filter-control-wrap {
      display: inline-flex;
      align-items: center;
      gap: 7px;

      .filter-title {
        font-size: 11.5px;
        font-weight: 600;
        color: #836999;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        white-space: nowrap;
      }

      .filter-dropdown {
        height: 32px;
        border-radius: 6px;
        border: 1px solid #DAD0E6;
        font-size: 12px;
        font-weight: 500;
        color: #391E3D;
        background-color: #ffffff;
        padding: 4px 10px;
        cursor: pointer;

        &:focus {
          border-color: #53174D;
          box-shadow: 0 0 0 2px rgba(83, 23, 77, 0.1);
        }
      }
    }

    /* Table Styles */
    .table-clean {
      th {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        color: #654A73;
        background: #FBFAFC;
        border-bottom: 1px solid #EBE5F1;
        padding: 11px 16px;
        user-select: none;
      }
      td {
        padding: 12px 16px;
        font-size: 13px;
        border-bottom: 1px solid #F6F3F9;
        vertical-align: middle;
      }
      tbody tr {
        transition: background-color 0.15s ease;
        &:hover {
          background-color: #FBFAFC;
        }
      }
    }

    /* Action Buttons */
    .cat-action-btn {
      width: 30px;
      height: 30px;
      border-radius: 6px;
      border: 1px solid #EBE5F1;
      background: #ffffff;
      color: #836999;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
      text-decoration: none;

      &:hover {
        background: #F6F3F9;
        color: #53174D;
        border-color: #DAD0E6;
      }

      &.btn-delete:hover {
        background: #F6F3F9;
        color: #53174D;
        border-color: #C9B6C7;
      }

      &.btn-pause:hover {
        background: #FBFAFD;
        color: #CD7E25;
        border-color: #FCCF96;
      }

      &.btn-play:hover {
        background: #FAF8FB;
        color: #9378AD;
        border-color: #E7E0EE;
      }
    }

    /* Form Controls */
    .form-control-sleek {
      border: 1px solid #DAD0E6;
      border-radius: 7px;
      font-size: 12.5px;
      color: #290E28;
      transition: all 0.15s ease;

      &:focus {
        border-color: #53174D;
        box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.1);
      }
    }

    .promotion-scope {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      .btn { min-height: 44px; white-space: normal; }
    }

    .promotion-form {
      .form-control-sleek { min-height: 44px; }
      .form-label { line-height: 1.5; }
      .input-group-text { min-height: 44px; }
      .badge { white-space: normal; line-height: 1.4; text-align: left; }
    }

    .promotion-product-preview {
      height: 44px;
      padding: 5px 8px;
      line-height: 1.3;
      > div:last-child { min-width: 0; }
    }

    .promotion-price-result {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 8px;
    }

    @media (max-width: 575.98px) {
      .promotion-scope { grid-template-columns: minmax(0, 1fr); }

      .table-clean {
        th, td {
          padding: 8px 8px;
        }
      }

      .dtr-child-table {
        .dtr-child-title {
          width: 32%;
          min-width: 90px;
          padding: 8px 10px;
          font-size: 11px;
          line-height: 1.3;
          vertical-align: middle;
          word-break: normal;
        }

        .dtr-child-data {
          padding: 8px 10px;
          font-size: 12px;
          word-break: break-word;
        }
      }
    }

    /* Branch Checkbox Card */
    .branch-card-select {
      border: 1px solid #EBE5F1;
      border-radius: 7px;
      padding: 8px 12px;
      background: #ffffff;
      transition: all 0.15s ease;

      &:hover {
        border-color: #DAD0E6;
        background: #FBFAFC;
      }
    }
  `]
})
export class PromotionsListComponent implements OnInit {
  private readonly api = inject(PromotionApi);
  private readonly destroy = inject(DestroyRef);
  private listRequest?: Subscription;
  private targetsRequest?: Subscription;
  private countRequest?: Subscription;
  readonly expandedRowIds = new Set<string>();
  readonly promotionTemplate = () => this.api.template();
  readonly importPromotions = (file: File) => this.api.import(file);

  counts: PromotionCounts = { all: 0, active: 0, scheduled: 0, expired: 0, paused: 0, individual: 0, bulk: 0, totalSavingsGiven: null };
  paginatedPromotions: Promotion[] = [];
  total = 0;
  readonly selectedStatus = 'all';
  selectedScope = 'all';
  selectedDiscountType = 'all';
  searchTerm = '';
  pageSize = 25;
  currentPage = 1;
  loading = false;
  error = '';
  actionError = '';
  busy = false;

  isEditing = false;
  private activePromoModalRef?: NgbModalRef;
  formPromo: Partial<Promotion> = {};
  formError = '';
  targetsLoading = false;
  targetsError = '';
  countError = '';
  masterCategories: PromotionTargets['categories'] = [];
  allSubCategories: PromotionTargets['subcategories'] = [];
  brands: PromotionTargets['brands'] = [];
  readonly productFocus = new Subject<string>();
  productSearch = '';
  productSearchError = '';
  private bulkTitle = '';
  bulkCategory = '';
  bulkSubCategory = '';
  bulkBrand = '';

  constructor(private modalService: NgbModal) {}

  ngOnInit(): void { this.onPageChange(1); }

  get currentEndIndex(): number { return Math.min(this.currentPage * this.pageSize, this.total); }
  get bulkFilteredSubCategories() { return this.subcategories(this.bulkCategory); }
  get bulkFilteredBrands() { return this.brands; }

  private subcategories(categoryId: string) {
    return this.allSubCategories.filter(item => !categoryId || item.categoryId === categoryId);
  }

  toggleRowExpand(id: string): void {
    if (this.expandedRowIds.has(id)) this.expandedRowIds.delete(id);
    else this.expandedRowIds.add(id);
  }

  isRowExpanded(id: string): boolean { return this.expandedRowIds.has(id); }

  setScopeTab(scope: string): void { this.selectedScope = scope; this.onPageChange(1); }
  onSearchChange(): void { this.onPageChange(1, 300); }
  clearSearch(): void { this.searchTerm = ''; this.onPageChange(1); }

  onPageChange(page: number, delay = 0): void {
    this.listRequest?.unsubscribe();
    this.currentPage = page;
    this.loading = true;
    this.error = '';
    this.expandedRowIds.clear();
    const query = {
      search: this.searchTerm.trim(), status: this.selectedStatus, scope: this.selectedScope,
      discountType: this.selectedDiscountType, page, pageSize: this.pageSize,
    };
    this.listRequest = timer(delay).pipe(
      switchMap(() => this.api.list(query).pipe(loaderMode(delay ? 'corner' : 'screen'))),
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: result => {
        this.paginatedPromotions = result.data;
        this.total = result.total;
        this.counts = result.summary;
        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > lastPage) {
          // Schedule the replacement after this request completes.
          this.loading = false;
          queueMicrotask(() => { if (!this.destroy.destroyed && this.currentPage === page) this.onPageChange(lastPage); });
        }
      },
      error: () => {
        this.paginatedPromotions = [];
        this.total = 0;
        this.error = 'Could not load promotions. Use Reload to try again.';
      },
    });
  }

  resetFilters(): void {
    this.selectedScope = this.selectedDiscountType = 'all';
    this.clearSearch();
  }

  openCreateModal(content: TemplateRef<unknown>): void {
    const format = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' });
    const now = Date.now();
    this.isEditing = false;
    this.formPromo = {
      title: PRICE_DROPS_TITLE, badgeText: 'SPECIAL OFFER', scope: 'individual', bulkTargetType: 'category',
      discountType: 'percentage', discountValue: 10,
      startDate: format.format(now), endDate: format.format(now + 14 * 86400000),
    };
    this.openModal(content);
  }

  openEditModal(promotion: Promotion, content: TemplateRef<unknown>): void {
    this.isEditing = true;
    this.formPromo = { ...promotion, title: promotion.scope === 'individual' ? PRICE_DROPS_TITLE : promotion.title };
    this.openModal(content);
  }

  private openModal(content: TemplateRef<unknown>): void {
    const form = this.formPromo;
    this.bulkTitle = form.scope === 'bulk' ? form.title ?? '' : '';
    this.bulkCategory = form.bulkTargetType === 'category' ? form.bulkTargetId ?? '' : '';
    this.bulkSubCategory = form.bulkTargetType === 'subcategory' ? form.bulkTargetId ?? '' : '';
    this.bulkBrand = form.bulkTargetType === 'brand' ? form.bulkTargetId ?? '' : '';
    this.productSearch = form.productName ?? '';
    this.productSearchError = this.formError = this.targetsError = this.countError = '';
    this.activePromoModalRef = this.modalService.open(content, { size: 'lg', centered: true, backdrop: 'static', beforeDismiss: () => !this.busy });
    this.activePromoModalRef.hidden.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => {
      this.targetsRequest?.unsubscribe();
      this.countRequest?.unsubscribe();
    });
    if (form.scope === 'bulk') {
      this.loadTargets();
      this.updateEstimatedSkus();
    }
  }

  setFormScope(scope: PromotionSave['scope']): void {
    if (this.formPromo.scope === scope) return;
    if (this.formPromo.scope === 'bulk') this.bulkTitle = this.formPromo.title ?? '';
    this.formPromo.scope = scope;
    this.formPromo.title = scope === 'individual' ? PRICE_DROPS_TITLE : this.bulkTitle;
    this.formError = '';
    if (scope === 'bulk') {
      this.loadTargets();
      this.updateEstimatedSkus();
    } else {
      this.targetsRequest?.unsubscribe();
      this.targetsError = '';
      this.calculatePromoPrice();
    }
  }

  readonly searchProducts = (input: Observable<string>): Observable<PromotionProduct[]> => merge(
    input.pipe(map(value => ({ value, delay: 250 }))),
    this.productFocus.pipe(map(value => ({ value, delay: 0 }))),
  ).pipe(
    switchMap(({ value, delay }) => {
      this.productSearchError = '';
      const search = value.trim();
      return timer(delay).pipe(
        switchMap(() => this.api.targets({ search, page: 1, pageSize: 8, includeCatalog: 'false' }).pipe(loaderMode('corner'))),
        map(result => result.products.data),
        catchError(() => {
          this.productSearchError = 'Could not search products. Try again.';
          return of([]);
        }),
      );
    }),
  );

  readonly formatProduct = (product: PromotionProduct): string =>
    product.sku ? product.name + ' · ' + product.sku : product.name;

  changeProductSearch(value: string): void {
    this.productSearch = value;
    this.formPromo.productId = null;
    this.formPromo.productName = null;
    this.formPromo.productImage = null;
    this.formPromo.originalPrice = null;
    this.calculatePromoPrice();
  }

  selectProduct(event: NgbTypeaheadSelectItemEvent<PromotionProduct>): void {
    event.preventDefault();
    const product = event.item;
    this.productSearch = this.formatProduct(product);
    this.formPromo.productId = product.id;
    this.formPromo.productName = product.name;
    this.formPromo.productImage = product.image;
    this.formPromo.originalPrice = product.price;
    this.calculatePromoPrice();
  }

  loadTargets(force = false): void {
    if (!force && this.masterCategories.length && this.allSubCategories.length && this.brands.length) {
      this.targetsLoading = false;
      this.targetsError = '';
      return;
    }
    this.targetsRequest?.unsubscribe();
    this.targetsLoading = true;
    this.targetsError = '';
    this.targetsRequest = this.api.targets({ page: 1, pageSize: 1, includeProducts: 'false' }).pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.targetsLoading = false; }),
    ).subscribe({
      next: result => {
        this.masterCategories = result.categories;
        this.allSubCategories = result.subcategories;
        this.brands = result.brands;
      },
      error: () => { this.targetsError = 'Could not load the catalog. Try again.'; },
    });
  }

  onBulkTargetTypeChange(): void {
    this.bulkCategory = this.bulkSubCategory = this.bulkBrand = '';
    this.loadTargets();
    this.updateEstimatedSkus();
  }
  onBulkCategoryChange(): void { this.bulkSubCategory = ''; this.onBulkSubCategoryChange(); }
  onBulkSubCategoryChange(): void {
    this.bulkBrand = '';
    this.updateEstimatedSkus();
  }
  onBulkBrandChange(): void { this.updateEstimatedSkus(); }

  private get bulkTargetId(): string {
    switch (this.formPromo.bulkTargetType) {
      case 'category': return this.bulkCategory;
      case 'subcategory': return this.bulkSubCategory;
      case 'brand': return this.bulkBrand;
      default: return '';
    }
  }

  private updateEstimatedSkus(): void {
    this.countRequest?.unsubscribe();
    this.countError = '';
    this.formPromo.estimatedItemsCount = undefined;
    const type = this.formPromo.bulkTargetType;
    const id = this.bulkTargetId;
    if (!type || !id) return;
    this.countRequest = this.api.count(type, id).pipe(loaderMode('corner'), takeUntilDestroyed(this.destroy)).subscribe({
      next: result => { this.formPromo.estimatedItemsCount = result.count; },
      error: () => { this.countError = 'SKU count unavailable.'; },
    });
  }


  calculatePromoPrice(): void {
    const price = this.formPromo.originalPrice ?? 0;
    const value = Number(this.formPromo.discountValue) || 0;
    const discount = this.formPromo.discountType === 'percentage' ? price * value / 100 : value;
    this.formPromo.promoPrice = Math.max(0, Math.round((price - discount) * 100) / 100);
  }

  savePromotion(): void {
    if (this.busy) return;
    const { id, scope, discountType, startDate, endDate } = this.formPromo;
    const title = scope === 'individual' ? PRICE_DROPS_TITLE : this.formPromo.title?.trim();
    const badgeText = this.formPromo.badgeText?.trim() || null;
    const discountValue = Number(this.formPromo.discountValue);
    const productId = scope === 'individual' ? this.formPromo.productId ?? null : null;
    const bulkTargetType = scope === 'bulk' ? this.formPromo.bulkTargetType ?? null : null;
    const bulkTargetId = scope === 'bulk' ? this.bulkTargetId || null : null;

    if (!title || !scope || !discountType || !startDate || !endDate || endDate < startDate ||
        !Number.isFinite(discountValue) || discountValue <= 0 || (discountType === 'percentage' && discountValue > 100) ||
        (scope === 'individual' ? !productId : !bulkTargetId || !bulkTargetType)) {
      void showSaveValidation('Enter a title, badge, target, valid discount, and a valid date range.');
      return;
    }
    this.busy = true;
    this.formError = '';
    this.api.save({ title, badgeText, scope, productId, bulkTargetId, bulkTargetType, discountType, discountValue, startDate, endDate }, id)
      .pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
        next: () => {
          this.activePromoModalRef?.close();
          this.onPageChange(id ? this.currentPage : 1);
          void showSaveSuccess('Promotion saved.');
        },
        error: error => {
          this.formError = error.error?.title || error.error?.message || 'Could not save the promotion.';
          showFeedback(this.formError, 'error');
        },
      });
  }

  async deletePromotion(promotion: Promotion): Promise<void> {
    if (this.busy || !await confirmAction('Delete promotion "' + promotion.title + '"?') || this.destroy.destroyed || this.busy) return;
    this.busy = true;
    this.actionError = '';
    this.api.delete(promotion.id).pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
      next: () => { showFeedback('Promotion deleted.'); this.onPageChange(this.currentPage); },
      error: error => {
        this.actionError = error.error?.title || 'Could not delete the promotion.';
        showFeedback(this.actionError, 'error');
      },
    });
  }
}

export { PromotionsListComponent as PromotionsList };
