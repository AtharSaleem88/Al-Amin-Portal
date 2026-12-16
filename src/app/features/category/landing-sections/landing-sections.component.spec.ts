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
    http.expectOne('/api/landing-page/admin').flush({
      sections: [],
      categories: [{ id: 'c1', name: 'Dairy' }],
      subcategories: [{ id: 's1', categoryId: 'c1', name: 'Fresh Milk' }],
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
    expect(request.request.body[0]).toEqual({ title: 'Section 2', categoryId: 'c1', subcategoryId: 's1' });
    expect(request.request.body.length).toBe(8);
    request.flush(request.request.body);
    expect(alert).toHaveBeenCalledWith(jasmine.objectContaining({ icon: 'success', text: 'Landing page sections published.' }));
    expect(component.isDirty).toBeFalse();
    http.verify();
  });
});
