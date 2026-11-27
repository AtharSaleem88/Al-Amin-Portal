import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LockScreen } from './lock-screen.component';

describe('LockScreen', () => {
  let component: LockScreen;
  let fixture: ComponentFixture<LockScreen>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [LockScreen]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LockScreen);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
