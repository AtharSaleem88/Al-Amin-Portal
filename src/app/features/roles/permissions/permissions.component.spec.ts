import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { Permissions } from './permissions.component';

describe('Permissions', () => {
  let component: Permissions;
  let fixture: ComponentFixture<Permissions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [Permissions]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Permissions);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('keeps built-in roles read-only and saves the custom role’s matrix', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/ApplicationRole/PermissionMatrix').flush({
      modules: [],
      roles: [
        { id: 'protected', role: 'Admin', allowedKeys: ['staff.view'], isProtected: true },
        { id: 'custom', role: 'Support', allowedKeys: ['staff.view'], isProtected: false },
      ],
    });
    http.expectOne(request => request.url === '/api/Staff/Directory').flush({
      data: [], total: 0, page: 1, pageSize: 8, summary: { total: 0, staff: 0, riders: 0 },
    });
    component.saveRolePermissions();
    http.expectNone('/api/ApplicationRole/protected/Permissions');
    component.selectRole('Support');
    component.saveRolePermissions();
    const save = http.expectOne('/api/ApplicationRole/custom/Permissions');
    expect(save.request.method).toBe('PUT');
    expect(save.request.body).toEqual({ allowedKeys: ['staff.view'] });
    save.flush(null);
    http.verify();
  });
});
