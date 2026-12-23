import type { AuthenticationService } from './auth.service';

const pages = [
  ['orders.view', '/orders/list'],
  ['dashboard.read', '/index'],
  ['products.view', '/product/list'],
  ['promotions.view', '/promotions/list'],
  ['customers.view', '/customer/list'],
  ['products.manage_brands', '/category/list'],
  ['marketing.push_send', '/marketing/push-notifications'],
  ['branch.view_settings', '/store-settings'],
  ['staff.view', '/role/list'],
  ['staff.logs_read', '/role/audit-logs'],
] as const;

/** The first page this account can open. */
export function landingPage(auth: AuthenticationService): string {
  if (auth.user?.role === 'Admin') return '/index';
  return pages.find(([permission]) => auth.can(permission))?.[1] ?? '/no-access';
}
