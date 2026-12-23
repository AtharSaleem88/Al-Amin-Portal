import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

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
    http.expectOne('/api/roles/permission-matrix').flush({
      modules: [],
      roles: [
        { id: 'protected', role: 'Admin', allowedKeys: ['staff.view'], isProtected: true },
        { id: 'custom', role: 'Support', allowedKeys: ['staff.view'], isProtected: false },
        { id: 'customer', role: 'Customer', allowedKeys: [], isProtected: true },
        { id: 'rider', role: 'Rider', allowedKeys: [], isProtected: true },
      ],
    });
    http.expectOne(request => request.url === '/api/staff').flush({
      data: [], total: 0, page: 1, pageSize: 8, summary: { total: 0, staff: 0, riders: 0 },
    });
    component.saveRolePermissions();
    http.expectNone('/api/roles/protected/permissions');
    fixture.detectChanges();
    expect(component.roles.map(role => role.role)).toEqual(['Admin', 'Support']);
    expect(fixture.nativeElement.querySelector('table thead').textContent.trim()).toBe('NameRole');
    http.expectNone(request => request.url.includes('/AccessProfile'));
    component.selectRole('Support');
    component.saveRolePermissions();
    const save = http.expectOne('/api/roles/custom/permissions');
    expect(save.request.method).toBe('PUT');
    expect(save.request.body).toEqual({ allowedKeys: ['staff.view'] });
    save.flush(null);
    http.verify();
  });

  it('lets an admin change a rider override and return another permission to inheritance', () => {
    const http = TestBed.inject(HttpTestingController);
    const admin = spyOnProperty(component, 'isAdmin').and.returnValue(false);
    http.expectOne('/api/roles/permission-matrix').flush({
      roles: [],
      modules: [{ id: 'staff', permissions: [
        { key: 'staff.view', label: 'View staff', isSupported: true },
        { key: 'staff.manage', label: 'Manage staff', isSupported: true },
      ] }],
    });
    http.expectOne(request => request.url === '/api/staff').flush({
      data: [{ id: 'rider-1', userId: 'user-1', kind: 'Rider', name: 'Delivery Rider', role: 'Rider', roles: ['Rider'] }],
      total: 1, page: 1, pageSize: 8,
    });
    fixture.detectChanges();
    const editSelector = 'button[aria-label="Edit permissions for Delivery Rider"]';
    expect(fixture.nativeElement.querySelector(editSelector)).toBeNull();
    admin.and.returnValue(true);
    fixture.detectChanges();
    fixture.nativeElement.querySelector(editSelector).click();
    const profileUrl = '/api/users/user-1/permissions';
    http.expectOne(profileUrl).flush({
      userId: 'user-1', isProtected: false, isActive: true, roleDefaults: ['staff.view'],
      legacyGrants: [], effectivePermissions: [], overrides: { 'staff.view': false },
    });
    component.inheritUserPermission('staff.view');
    expect(component.isUserPermissionEnabled('staff.view')).toBeTrue();
    component.setStaffPermission('staff.manage', true);
    const modal = jasmine.createSpyObj<NgbActiveModal>('NgbActiveModal', ['close']);
    component.saveStaffPermissions(modal);
    const save = http.expectOne(profileUrl);
    expect(save.request.method).toBe('PUT');
    expect(save.request.body).toEqual({ 'staff.manage': true });
    save.flush(null);
    expect(modal.close).toHaveBeenCalled();
    http.verify();
  });
});
