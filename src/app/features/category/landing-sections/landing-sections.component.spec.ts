import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import Swal from 'sweetalert2';
import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { LandingSectionsComponent } from './landing-sections.component';

describe('LandingSectionsComponent', () => {
  it('saves up to eight sections in display order with the selected subcategory', () => {
    const alert = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, isDenied: false, isDismissed: false });
    TestBed.configureTestingModule({ imports: [LandingSectionsComponent], providers: portalSmokeProviders });
    const fixture = TestBed.createComponent(LandingSectionsComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/landing-page/layout').flush({
      sections: [],
      categories: [{ id: 'c1', name: 'Dairy' }],
      subcategories: [{ id: 's1', categoryId: 'c1', name: 'Fresh Milk' }],
      products: [],
    });

    for (let number = 1; number <= 9; number++) {
      component.draft = { title: 'Section ' + number, categoryId: 'c1', subcategoryId: 's1' };
      component.addSection();
    }
    expect(component.sections.length).toBe(8);
    expect(alert).toHaveBeenCalledWith(jasmine.objectContaining({ icon: 'warning', text: 'You can add up to eight sections.' }));
    component.moveSection(1, -1);
    component.save();

    const request = http.expectOne('/api/landing-page/sections');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body[0]).toEqual({ title: 'Section 2', categoryId: 'c1', subcategoryId: 's1', productIds: [] });
    expect(request.request.body.length).toBe(8);
    request.flush(request.request.body);
    expect(alert).toHaveBeenCalledWith(jasmine.objectContaining({ icon: 'success', text: 'Landing page sections published.' }));
    expect(component.isDirty).toBeFalse();
    http.verify();
  });

  it('saves the chosen products in order and drops those outside a new subcategory', () => {
    spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, isDenied: false, isDismissed: false });
    TestBed.configureTestingModule({ imports: [LandingSectionsComponent], providers: portalSmokeProviders });
    const fixture = TestBed.createComponent(LandingSectionsComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const product = (id: string, subcategoryId: string | null) => ({
      id, name: 'Product ' + id, productCode: id, price: 100, quantity: 5, categoryId: 'c1', subcategoryId, isAvailable: true, image: '',
    });
    fixture.detectChanges();
    http.expectOne('/api/landing-page/layout').flush({
      sections: [{ title: 'Dairy', categoryId: 'c1', subcategoryId: null, productIds: ['b', 'a'] }],
      categories: [{ id: 'c1', name: 'Dairy' }],
      subcategories: [{ id: 's1', categoryId: 'c1', name: 'Fresh Milk' }],
      products: [product('a', 's1'), product('b', null)],
    });
    fixture.detectChanges();

    const section = component.sections[0];
    expect(section.products.map(row => row.id)).toEqual(['b', 'a']);
    expect(component.isDirty).toBeFalse();
    component.setProducts(section, [product('c', 's1'), ...section.products]);
    expect(component.isDirty).toBeTrue();
    component.save();
    const request = http.expectOne('/api/landing-page/sections');
    expect(request.request.body[0].productIds).toEqual(['c', 'b', 'a']);
    request.flush(request.request.body);
    expect(component.sections[0].products.map(row => row.id)).toEqual(['c', 'b', 'a']);
    expect(component.isDirty).toBeFalse();

    component.changeRowSubcategory(component.sections[0], 's1');
    expect(component.sections[0].products.map(row => row.id)).toEqual(['c', 'a']);
    http.verify();
  });

  it('saves the Al-Amin products on their own and keeps failed sections unsaved', () => {
    const alert = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, isDenied: false, isDismissed: false });
    TestBed.configureTestingModule({ imports: [LandingSectionsComponent], providers: portalSmokeProviders });
    const fixture = TestBed.createComponent(LandingSectionsComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const product = (id: string) => ({
      id, name: 'Product ' + id, productCode: id, price: 100, quantity: 5, categoryId: 'c1', subcategoryId: null, isAvailable: true, image: '',
    });
    fixture.detectChanges();
    http.expectOne('/api/landing-page/layout').flush({
      sections: [{ title: 'Dairy', categoryId: 'c1', subcategoryId: null, productIds: [] }],
      categories: [{ id: 'c1', name: 'Dairy' }], subcategories: [], products: [product('a'), product('b')], ownProductIds: ['b', 'a'],
    });
    fixture.detectChanges();
    expect(component.ownProducts.map(row => row.id)).toEqual(['b', 'a']);
    expect(component.isDirty).toBeFalse();

    component.setOwnProducts([product('c'), product('a')]);
    component.save();
    const own = http.expectOne('/api/landing-page/own-products');
    expect(own.request.body).toEqual(['c', 'a']);
    own.flush(['c', 'a']);
    http.expectNone('/api/landing-page/sections');
    expect(component.isDirty).toBeFalse();

    component.setOwnProducts([product('a')]);
    component.sections[0].title = 'Milk';
    component.save();
    http.expectOne('/api/landing-page/own-products').flush(['a']);
    http.expectOne('/api/landing-page/sections').flush('', { status: 500, statusText: 'Error' });
    expect(alert).toHaveBeenCalledWith(jasmine.objectContaining({ icon: 'error' }));
    expect(component.saving).toBeFalse();
    expect(component.isDirty).toBeTrue();
    component.save();
    http.expectNone('/api/landing-page/own-products');
    http.expectOne('/api/landing-page/sections').flush([{ title: 'Milk', categoryId: 'c1', subcategoryId: null, productIds: [] }]);
    expect(component.isDirty).toBeFalse();
    http.verify();
  });
});
