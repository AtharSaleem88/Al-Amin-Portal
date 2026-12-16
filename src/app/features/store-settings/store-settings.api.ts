import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export interface MapPoint { lat: number; lng: number }
export type HoursMode = 'all' | 'delivery' | 'takeaway' | 'dineIn';
export interface HoursGroup {
  mode: HoursMode;
  days: number[];
  opens: string;
  closes: string;
  reopens: string | null;
  finalClose: string | null;
}
export interface ZoneArea { placeId: string; name: string }

export interface DeliveryZone {
  name: string;
  boundary: MapPoint[];
  minimumOrder: number;
  deliveryCharge: number;
  landmark?: { name: string; position: MapPoint } | null;
  area?: ZoneArea | null;
  areas?: ZoneArea[] | null;
}
export interface StoreAddress {
  position: MapPoint | null;
  building: string;
  street: string;
  area: string;
  postalCode: string;
}
export interface StoreSettings {
  address: StoreAddress | null;
  settings: { name: string; delivery: boolean; takeaway: boolean; dineIn: boolean };
  separateHours: boolean;
  hours: HoursGroup[];
  zones: DeliveryZone[];
}

@Injectable({ providedIn: 'root' })
export class StoreSettingsApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/store-settings';

  get() {
    return this.http.get<StoreSettings>(this.url);
  }

  save(settings: StoreSettings) {
    return this.http.put<StoreSettings>(this.url, settings);
  }
}
