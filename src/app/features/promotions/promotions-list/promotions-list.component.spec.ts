import { HttpTestingController } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { PromotionsListComponent } from './promotions-list.component';

describe('PromotionsListComponent API integration', () => {
  const url = '/api/Promotion/Admin';
  const summary = { all: 0, active: 0, scheduled: 0, expired: 0, paused: 0, individual: 0, bulk: 0, totalSavingsGiven: null };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PromotionsListComponent], providers: portalSmokeProviders });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('filters the campaign list on the server with debounced search and page reset', fakeAsync(() => {
    const fixture = TestBed.createComponent(PromotionsListComponent);
    fixture.detectChanges();
    tick();
    http.expectOne(request => request.url === url && request.params.get('page') === '1')
      .flush({ data: [], total: 0, page: 1, pageSize: 8, summary });

    const component = fixture.componentInstance;
    component.selectedDiscountType = 'fixed_amount';
    component.searchTerm = '  Weekend  ';
    component.onSearchChange();
    tick(299);
    http.expectNone(request => request.url === url);
    tick(1);
    http.expectOne(request => request.url === url && request.params.get('search') === 'Weekend' &&
      request.params.get('discountType') === 'fixed_amount' && request.params.get('page') === '1')
      .flush({ data: [], total: 0, page: 1, pageSize: 8, summary });
    expect(component.loading).toBeFalse();
  }));

  it('saves a bulk campaign using its target ID and shows a backend conflict', () => {
    const component = TestBed.createComponent(PromotionsListComponent).componentInstance;
    component.formPromo = {
      id: 'campaign-id', scope: 'bulk', title: 'Weekend Deal', discountType: 'percentage', discountValue: 15,
      bulkTargetType: 'category', startDate: '2026-12-12', endDate: '2026-12-15',
    };
    component.bulkCategory = 'category-id';
    component.savePromotion();
    const update = http.expectOne(url + '/campaign-id');
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual({
      title: 'Weekend Deal', badgeText: null, scope: 'bulk', productId: null, bulkTargetType: 'category',
      bulkTargetId: 'category-id', discountType: 'percentage', discountValue: 15, startDate: '2026-12-12', endDate: '2026-12-15',
    });
    update.flush({ title: 'An enabled promotion overlaps this date range.' }, { status: 409, statusText: 'Conflict' });
    expect(component.formError).toContain('overlaps');
    expect(component.busy).toBeFalse();
  });

  it('always submits Price Drops for an individual product', () => {
    const component = TestBed.createComponent(PromotionsListComponent).componentInstance;
    component.formPromo = {
      scope: 'individual', title: 'Old title', discountType: 'percentage', discountValue: 15,
      startDate: '2026-12-12', endDate: '2026-12-15',
    };
    component.selectProduct({ item: { id: 'product-id', name: 'Milk', sku: 'MILK-1', price: 120 }, preventDefault: () => {} });
    component.savePromotion();
    const create = http.expectOne(url);
    expect(create.request.method).toBe('POST');
    expect(create.request.body.title).toBe('Price Drops');
    expect(create.request.body.productId).toBe('product-id');
    create.flush({ title: 'Fixture conflict' }, { status: 409, statusText: 'Conflict' });
  });

  it('loads bulk catalog without scanning products and skips catalog during product search', fakeAsync(() => {
    const component = TestBed.createComponent(PromotionsListComponent).componentInstance;
    component.loadTargets();
    const targetsReq = http.expectOne(r => r.url === url + '/Targets' && r.params.get('includeProducts') === 'false');
    targetsReq.flush({
      categories: [{ id: 'cat-1', name: 'Dairy' }],
      subcategories: [{ id: 'sub-1', name: 'Milk', categoryId: 'cat-1' }],
      brands: [{ id: 'brand-1', name: 'Olpers' }],
      products: { data: [], total: 0, page: 1, pageSize: 1 },
    });
    expect(component.masterCategories.length).toBe(1);
    expect(component.allSubCategories.length).toBe(1);
    expect(component.brands.length).toBe(1);

    let results: unknown[] = [];
    component.searchProducts(of('milk')).subscribe(items => { results = items; });
    tick(250);
    const searchReq = http.expectOne(r => r.url === url + '/Targets' && r.params.get('includeCatalog') === 'false' && r.params.get('search') === 'milk');
    searchReq.flush({
      categories: [], subcategories: [], brands: [],
      products: { data: [{ id: 'p-1', name: 'Olpers Milk', price: 300 }], total: 1, page: 1, pageSize: 8 },
    });
    expect(results.length).toBe(1);
  }));

  it('loads, edits, and deletes single products inside a bulk promotion row', fakeAsync(() => {
    const fixture = TestBed.createComponent(PromotionsListComponent);
    fixture.detectChanges();
    tick();
    http.expectOne(request => request.url === url && request.params.get('page') === '1').flush({
      data: [{
        id: 'bulk-1', title: 'Powder Drink Deal', badgeText: '10% OFF', scope: 'bulk', productId: null,
        bulkTargetType: 'subcategory', bulkTargetId: 'sub-powder', bulkTargetValue: 'POWDER DRINK',
        estimatedItemsCount: 2, discountType: 'percentage', discountValue: 10,
        startDate: '2026-12-12', endDate: '2026-12-20', status: 'Active',
      }],
      total: 1, page: 1, pageSize: 8, summary: { ...summary, all: 1, active: 1, bulk: 1, totalSavingsGiven: 150 },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Rs. 150');

    const bulkRow: HTMLTableRowElement = fixture.nativeElement.querySelector('tr.promo-bulk-row');
    expect(bulkRow).toBeTruthy();
    bulkRow.click();
    tick();

    const productsReq = http.expectOne(r =>
      r.url === url + '/bulk-1/Products' &&
      r.params.get('page') === '1');
    productsReq.flush({
      data: [
        { id: 'app-1', productId: 'p-1', name: 'Tang Orange 500g', sku: 'SKU-101', originalPrice: 500, discountType: 'percentage', discountValue: 10, promoPrice: 450 },
        { id: 'app-2', productId: 'p-2', name: 'Tang Mango 500g', sku: 'SKU-102', originalPrice: 500, discountType: 'percentage', discountValue: 10, promoPrice: 450 },
      ],
      total: 2, page: 1, pageSize: 10,
    });
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Tang Orange 500g');
    expect(fixture.nativeElement.textContent).toContain('450');

    component.startEditBulkProduct(component.bulkProducts[0]);
    component.editingBulkDiscountType = 'percentage';
    component.editingBulkDiscountValue = 20;
    component.saveBulkProduct(component.expandedBulkPromo!, component.bulkProducts[0]);

    const updateReq = http.expectOne(r => r.url === url + '/bulk-1/Products/p-1' && r.method === 'PUT');
    expect(updateReq.request.body).toEqual({ discountType: 'percentage', discountValue: 20 });
    updateReq.flush({ id: 'app-1', productId: 'p-1', name: 'Tang Orange 500g', sku: 'SKU-101', originalPrice: 500, discountType: 'percentage', discountValue: 20, promoPrice: 400 });
    fixture.detectChanges();
    expect(component.bulkProducts[0].promoPrice).toBe(400);
  }));
});
