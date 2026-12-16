import { portalSmokeProviders } from '../../../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Categories } from './categories';

describe('Categories', () => {
  let component: Categories;
  let fixture: ComponentFixture<Categories>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [Categories]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Categories);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and reflect summary metrics', () => {
    expect(component).toBeTruthy();
    component.summary = {
      all: 12,
      active: 9,
      inactive: 3,
      totalSubCategories: 28,
      totalProducts: 450,
    };
    fixture.detectChanges();
    expect(component.totalDepartments).toBe(12);
    expect(component.activeDepartments).toBe(9);
    expect(component.totalSubCategories).toBe(28);
    expect(component.totalProducts).toBe(450);
  });
});
