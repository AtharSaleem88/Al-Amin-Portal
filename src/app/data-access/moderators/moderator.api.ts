import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

// ModeratorPermission.cs defines the supported grants.
export const moderatorPermissions = ['dashboard.read', 'fulfillment.read', 'fulfillment.update'] as const;
export type ModeratorPermission = typeof moderatorPermissions[number];

@Injectable({ providedIn: 'root' })
export class ModeratorApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiBaseUrl;

  permissions(staffId: string) {
    return this.http.get<ModeratorPermission[]>(this.endpoint(staffId));
  }

  grant(staffId: string, permission: ModeratorPermission) {
    return this.http.put<void>(this.endpoint(staffId) + '/' + encodeURIComponent(permission), null);
  }

  revoke(staffId: string, permission: ModeratorPermission) {
    return this.http.delete<void>(this.endpoint(staffId) + '/' + encodeURIComponent(permission));
  }

  private endpoint(staffId: string): string {
    return this.baseUrl + '/admin/moderators/' + encodeURIComponent(staffId) + '/permissions';
  }
}
