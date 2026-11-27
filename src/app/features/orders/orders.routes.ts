import { Route } from '@angular/router';
import { backendUnavailable } from '@shared/ui/backend-unavailable/backend-unavailable.route';

export const ORDER_ROUTES: Route[] = [
  {
    path: 'list',
    loadComponent: () => import('./pages/order-lookup.component').then(module => module.OrderLookupComponent),
    data: { title: 'Customer Orders' },
  },
  backendUnavailable('returns', 'Order Returns', 'The backend does not yet expose return management.'),
  backendUnavailable('feedback', 'Customer Feedback & Reviews', 'The backend does not yet expose feedback moderation.'),
  {
    path: 'detail',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'cart',
    redirectTo: 'list',
    pathMatch: 'full',
  },
];

export const ORDERS_ROUTES = ORDER_ROUTES;
