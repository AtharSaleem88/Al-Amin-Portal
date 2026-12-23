import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthenticationService } from '@core/auth/auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  const open = (data: object, permissions: string[], role = 'Staff') => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: AuthenticationService, useValue: {
      user: { role }, can: (key: string) => role === 'Admin' || permissions.includes(key),
    } }] });
    const result = TestBed.runInInjectionContext(() =>
      roleGuard({ data } as unknown as ActivatedRouteSnapshot, { url: '/x' } as RouterStateSnapshot));
    return result instanceof UrlTree ? result.toString() : result;
  };
  const products = { roles: ['Admin', 'Staff'], permission: 'products.view' };

  it('opens a page only with its permission and otherwise goes to one that can open', () => {
    expect(open(products, ['products.view'])).toBeTrue();
    expect(open(products, ['staff.view'])).toBe('/role/list');
    expect(open(products, [])).toBe('/no-access');
    expect(open(products, [], 'Admin')).toBeTrue();
    expect(open({ ...products, roles: ['Admin'] }, ['products.view'])).toBe('/product/list');
  });
});
