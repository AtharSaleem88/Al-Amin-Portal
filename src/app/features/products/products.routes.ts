import { Route } from '@angular/router';
import { roleGuard } from '@core/guards/role.guard';
import { ProductListComponent } from './list/product-list.component';
import { ManageProductComponent } from './manage-product/manage-product.component';

export const PRODUCT_ROUTES: Route[] = [
  {
    path: 'list',
    component: ProductListComponent,
    data: { title: 'Products' },
  },
  {
    path: 'manage',
    component: ManageProductComponent,
    canActivate: [roleGuard],
    data: { title: 'Manage Product', roles: ['Admin'] },
  },
  {
    path: 'images',
    redirectTo: '/image-gallery',
    pathMatch: 'full',
  },
  {
    path: 'add',
    component: ManageProductComponent,
    canActivate: [roleGuard],
    data: { title: 'Add Product', roles: ['Admin'] },
  },
  {
    path: 'edit',
    component: ManageProductComponent,
    canActivate: [roleGuard],
    data: { title: 'Edit Product', roles: ['Admin'] },
  },
  {
    path: 'details',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'grid',
    redirectTo: 'list',
    pathMatch: 'full',
  },
];

export const PRODUCTS_ROUTES = PRODUCT_ROUTES;
