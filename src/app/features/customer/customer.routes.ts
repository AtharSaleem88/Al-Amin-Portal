import { Route } from '@angular/router';
import { backendUnavailable } from '@shared/ui/backend-unavailable/backend-unavailable.route';

export const CUSTOMERS_ROUTES: Route[] = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  backendUnavailable('list', 'Customers', 'The customer list requires a paged admin API.'),
  {
    path: 'detail',
    redirectTo: 'list',
    pathMatch: 'full',
  },
];

export const CUSTOMER_ROUTES = CUSTOMERS_ROUTES;
