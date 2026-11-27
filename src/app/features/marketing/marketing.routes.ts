import { Route } from '@angular/router';
import { backendUnavailable } from '@shared/ui/backend-unavailable/backend-unavailable.route';

export const MARKETING_ROUTES: Route[] = [
  {
    path: '',
    redirectTo: 'push-notifications',
    pathMatch: 'full',
  },
  {
    path: 'push-notifications',
    loadComponent: () => import('./pages/notification-send.component').then(module => module.NotificationSendComponent),
    data: { title: 'Push Notifications' },
  },
  backendUnavailable('loyalty-points', 'Customer Loyalty Points', 'The backend does not yet expose the loyalty ledger.'),
  backendUnavailable('wallets', 'Customer Wallets Management', 'The backend does not yet expose the wallet ledger.'),
];

