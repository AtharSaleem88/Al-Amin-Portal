import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { LandingPageProduct } from '@data/categories/landing-page.api';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { SectionProductsComponent } from './section-products.component';

describe('SectionProductsComponent', () => {
  const product = (id: number): LandingPageProduct => ({
    id: 'p' + id, name: 'Product ' + id, productCode: 'code' + id, price: 100, quantity: 5,
    categoryId: 'c1', subcategoryId: null, isAvailable: true, image: '',
  });

  function create(products: LandingPageProduct[]) {
    TestBed.configureTestingModule({ imports: [SectionProductsComponent], providers: portalSmokeProviders });
    const fixture = TestBed.createComponent(SectionProductsComponent);
    fixture.componentRef.setInput('categoryId', 'c1');
    fixture.componentRef.setInput('products', products);
    fixture.componentInstance.productsChange.subscribe(next => fixture.componentRef.setInput('products', next));
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, http: TestBed.inject(HttpTestingController) };
  }

  it('adds, orders and removes products and stops at ten', () => {
    const { component } = create([]);
    const ids = () => component.products().map(row => row.id);
    for (let id = 1; id <= 11; id++) component.add(product(id));
    component.add(product(1));
    expect(ids()).toEqual(Array.from({ length: 10 }, (_, index) => 'p' + (index + 1)));
    component.move(9, 0);
    component.move(0, -1);
    expect(ids().slice(0, 3)).toEqual(['p10', 'p1', 'p2']);
    component.remove('p1');
    expect(ids().slice(0, 2)).toEqual(['p10', 'p2']);
  });

  it('searches the section source and shows a failure', fakeAsync(() => {
    const { fixture, component, http } = create([product(1)]);
    component.toggle();
    tick();
    http.expectOne(request => request.url === '/api/landing-page/products' && request.params.get('categoryId') === 'c1' &&
      !request.params.has('subcategoryId')).flush([product(1), product(2)]);
    fixture.detectChanges();
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('.add-button')) as HTMLButtonElement[];
    expect(buttons.map(button => [button.textContent!.trim(), button.disabled])).toEqual([['Added', true], ['Add', false]]);

    component.search = ' milk ';
    component.find(300);
    tick(300);
    http.expectOne(request => request.params.get('search') === 'milk').flush('', { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Try again');
    http.verify();
  }));
});
