import { HttpTestingController } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { PromotionApi } from '@data/promotions/promotion.api';
import { PromotionsListComponent } from './promotions-list.component';

describe('PromotionsListComponent API integration', () => {
  const url = '/api/promotions';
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

  it('uploads promotions from Excel', () => {
    TestBed.inject(PromotionApi).import(new File(['x'], 'promotions.xlsx')).subscribe();
    const upload = http.expectOne(url + '/import');
    expect(upload.request.method).toBe('POST');
    expect((upload.request.body as FormData).has('file')).toBeTrue();
    upload.flush({ message: '1 added | 0 skipped', file: null, fileName: null });
  });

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
    const targetsReq = http.expectOne(r => r.url === url + '/targets' && r.params.get('includeProducts') === 'false');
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
    const searchReq = http.expectOne(r => r.url === url + '/targets' && r.params.get('includeCatalog') === 'false' && r.params.get('search') === 'milk');
    searchReq.flush({
      categories: [], subcategories: [], brands: [],
      products: { data: [{ id: 'p-1', name: 'Olpers Milk', price: 300 }], total: 1, page: 1, pageSize: 8 },
    });
    expect(results.length).toBe(1);
  }));
});
