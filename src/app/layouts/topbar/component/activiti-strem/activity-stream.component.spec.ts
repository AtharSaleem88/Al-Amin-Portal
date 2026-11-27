import { portalSmokeProviders } from '../../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ActivitiStrem } from './activity-stream.component';

describe('ActivitiStrem', () => {
  let component: ActivitiStrem;
  let fixture: ComponentFixture<ActivitiStrem>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [ActivitiStrem]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ActivitiStrem);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
