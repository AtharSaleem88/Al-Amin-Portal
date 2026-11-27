import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Signup } from './signup.component';

describe('Signup', () => {
  let component: Signup;
  let fixture: ComponentFixture<Signup>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [Signup]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Signup);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
