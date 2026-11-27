import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CategoryEdit } from './category-edit.component';

describe('CategoryEdit', () => {
  let component: CategoryEdit;
  let fixture: ComponentFixture<CategoryEdit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [CategoryEdit]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CategoryEdit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
