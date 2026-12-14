import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export type CampaignAudience = 'all' | 'segment' | 'individual';

export interface CampaignTarget {
  targetType: CampaignAudience;
  targetSegment: string | null;
  targetCustomerId: string | null;
}

export interface NotificationCampaign extends CampaignTarget {
  id: string;
  title: string;
  message: string;
  status: string;
  targetCustomerName?: string | null;
  targetCustomerPhone?: string | null;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
  recipientsCount: number | null;
  deliveredCount: number | null;
  acceptedCount: number | null;
}

export interface NotificationRecipient {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
}

export interface NotificationSummary {
  all: number;
  sent: number;
  scheduled: number;
  draft: number;
  totalSentRecipients: number | null;
}

@Injectable({ providedIn: 'root' })
export class NotificationCampaignApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/Notification/Admin';

  list(params: { search: string; status: string; audience: string; page: number; pageSize: number }) {
    return this.http.get<{ data: NotificationCampaign[]; total: number; page: number; pageSize: number; summary: NotificationSummary }>(
      this.url, { params },
    );
  }

  segments() {
    return this.http.get<string[]>(this.url + '/Segments');
  }

  recipients(search: string) {
    return this.http.get<{ data: NotificationRecipient[] }>(this.url + '/Recipients', { params: { search, pageSize: 20 } });
  }

  estimate(target: CampaignTarget) {
    return this.http.post<{ count: number }>(this.url + '/Estimate', target);
  }

  create(campaign: CampaignTarget & { title: string; message: string; scheduledAt: string | null }) {
    return this.http.post<NotificationCampaign>(this.url, campaign);
  }

  cancel(id: string) {
    return this.http.post<NotificationCampaign>(this.url + '/' + encodeURIComponent(id) + '/Cancel', null);
  }
}
