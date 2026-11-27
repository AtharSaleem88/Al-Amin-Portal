import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CategoryAdd } from './category-add.component';

describe('CategoryAdd', () => {
  let component: CategoryAdd;
  let fixture: ComponentFixture<CategoryAdd>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [CategoryAdd]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CategoryAdd);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
