import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

// Sparedy.Models/Catalogs/Notification/SendNotificationRequest.cs.
export type SendNotificationRequest = { title: string; message: string } & (
  | { targetType: 'broadcast'; target: 'All' | 'Rider' | 'Customer'; customerIds: null }
  | { targetType: 'specific'; target: null; customerIds: string[] }
);

@Injectable({ providedIn: 'root' })
export class NotificationApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/Notification/SendAppNotification';

  send(message: SendNotificationRequest) {
    return this.http.post<{ message: string }>(this.url, message);
  }
}
