import type { Route } from '@angular/router';

export function backendUnavailable(path: string, title: string, backendGap: string): Route {
  return {
    path,
    loadComponent: () => import('./backend-unavailable.component').then(module => module.BackendUnavailableComponent),
    data: { title, backendGap },
  };
}
