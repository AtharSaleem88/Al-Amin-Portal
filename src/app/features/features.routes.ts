import { Route } from '@angular/router';
import { roleGuard } from '@core/guards/role.guard';

export const FEATURES_ROUTES: Route[] = [
  {
    path: 'store-settings',
    canActivate: [roleGuard],
    data: { title: 'Store Configuration', roles: ['Admin', 'Staff'], permission: 'branch.view_settings' },
    loadComponent: () => import('./store-settings/store-settings.component').then(module => module.StoreSettingsComponent),
  },
  {
    path: 'index',
    loadComponent: () => import('./dashboard/dashboard.component').then(module => module.DashboardComponent),
    canActivate: [roleGuard],
    data: { title: 'Dashboard', roles: ['Admin', 'Staff'], permission: 'dashboard.read' },
  },
  {
    path: 'product',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Staff'], permission: 'products.view' },
    loadChildren: () =>
      import('./products/products.routes').then((mod) => mod.PRODUCT_ROUTES),
  },
  {
    path: 'image-gallery',
    canActivate: [roleGuard],
    data: { title: 'Image Gallery', roles: ['Admin'] },
    loadComponent: () => import('./image-gallery/image-gallery.component').then(module => module.ImageGalleryComponent),
  },
  {
    path: 'category',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Staff'], permission: 'products.manage_brands' },
    loadChildren: () =>
      import('./category/category.routes').then((mod) => mod.CATEGORY_ROUTES),
  },
  {
    path: 'inventory',
    redirectTo: 'product/list',
    pathMatch: 'prefix',
  },
  {
    path: 'orders',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Staff'], permission: 'orders.view' },
    loadChildren: () =>
      import('./orders/orders.routes').then((mod) => mod.ORDER_ROUTES),
  },
  {
    path: 'attributes',
    canActivate: [roleGuard],
    data: { roles: ['Admin'] },
    loadChildren: () =>
      import('./attributes/attributes.routes').then((mod) => mod.ATTRIBUTES_ROUTES),
  },
  {
    path: 'role',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Staff'] },
    loadChildren: () =>
      import('./roles/roles.routes').then((mod) => mod.ROLE_ROUTES),
  },
  {
    path: 'customer',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Staff'], permission: 'customers.view' },
    loadChildren: () =>
      import('./customer/customer.routes').then((mod) => mod.CUSTOMERS_ROUTES),
  },
  {
    path: 'promotions',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Staff'], permission: 'promotions.view' },
    loadChildren: () =>
      import('./promotions/promotions.routes').then((mod) => mod.PROMOTION_ROUTES),
  },
  {
    path: 'coupons',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Staff'], permission: 'promotions.view' },
    loadChildren: () =>
      import('./coupons/coupons.routes').then((mod) => mod.COUPON_ROUTES),
  },
  {
    path: 'marketing',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Staff'], permission: 'marketing.push_send' },
    loadChildren: () =>
      import('./marketing/marketing.routes').then((mod) => mod.MARKETING_ROUTES),
  },
  {
    path: 'no-access',
    loadComponent: () => import('./no-access.component').then(module => module.NoAccessComponent),
    data: { title: 'No access' },
  },
  {
    path: 'charts',
    canActivate: [roleGuard],
    data: { roles: ['Admin'] },
    loadChildren: () =>
      import('./charts/charts.routes').then((mod) => mod.CHART_ROUTES),
  },
];

export const VIEW_ROUTES = FEATURES_ROUTES;
