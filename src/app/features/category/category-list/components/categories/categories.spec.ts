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

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
