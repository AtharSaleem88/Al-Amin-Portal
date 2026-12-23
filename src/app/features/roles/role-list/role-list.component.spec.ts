import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { RoleList } from './role-list.component';

describe('RoleList', () => {
  let fixture: ComponentFixture<RoleList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [RoleList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RoleList);
    fixture.detectChanges();
  });

  it('renders directory data without requesting time logs', () => {
    const http = TestBed.inject(HttpTestingController);
    const directory = http.expectOne(request => request.url === '/api/staff' && request.params.get('page') === '1');
    directory.flush({
      data: [{ id: 'staff-1', kind: 'Staff', name: 'Directory Staff', phone: '', role: 'Staff', isActive: true, isOnDuty: false }],
      total: 1, page: 1, pageSize: 8, summary: { total: 1, staff: 1, riders: 0 },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Directory Staff');
    http.expectNone(request => request.url === '/api/staff/time-logs');
    http.verify();
  });
});
