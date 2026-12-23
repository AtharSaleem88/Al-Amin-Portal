import { Route } from '@angular/router';
import { roleGuard } from '@core/guards/role.guard';
import { CategoryListComponent } from './category-list/category-list.component';
import { CategoryEditComponent } from './category-edit/category-edit.component';
import { CategoryAddComponent } from './category-add/category-add.component';
import { SubCategoryComponent } from './sub-category/sub-category.component';
import { BrandsComponent } from './brands/brands.component';
import { LandingSectionsComponent } from './landing-sections/landing-sections.component';

export const CATEGORY_ROUTES: Route[] = [
  {
    path: 'list',
    component: CategoryListComponent,
    data: { title: 'Master Categories' },
  },
  {
    path: 'sub-category',
    component: SubCategoryComponent,
    data: { title: 'Sub Categories' },
  },
  {
    path: 'brands',
    component: BrandsComponent,
    data: { title: 'Brands' },
  },
  {
    path: 'landing-sections',
    component: LandingSectionsComponent,
    canActivate: [roleGuard],
    data: { title: 'Landing Page Sections', roles: ['Admin'] },
  },
  {
    path: 'edit',
    component: CategoryEditComponent,
    data: { title: 'Category Edit' },
  },
  {
    path: 'add',
    component: CategoryAddComponent,
    data: { title: 'Create Category' },
  },
];

export const CATEGORIES_ROUTES = CATEGORY_ROUTES;
