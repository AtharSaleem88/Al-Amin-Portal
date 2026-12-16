import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { confirmAction } from '@shared/utils/confirmation';
import { showFeedback } from '@shared/utils/save-alert';
import { DeliveryZone, HoursGroup, HoursMode, MapPoint, StoreAddress, StoreSettings, StoreSettingsApi, ZoneArea } from './store-settings.api';
import { StoreMapComponent } from './store-map.component';

@Component({
  selector: 'app-store-settings',
  imports: [FormsModule, StoreMapComponent],
  templateUrl: './store-settings.component.html',
  styleUrl: './store-settings.component.scss',
})
export class StoreSettingsComponent {
  private readonly api = inject(StoreSettingsApi);
  private readonly destroy = inject(DestroyRef);
  readonly steps = ['Store address', 'Opening hours', 'Delivery zones'];
  readonly days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  private readonly methods = [
    { key: 'delivery', label: 'Delivery' },
    { key: 'takeaway', label: 'Takeaway' },
    { key: 'dineIn', label: 'Dine-in' },
  ] as const;

  address: StoreAddress = { position: null, building: '', street: '', area: '', postalCode: '' };
  latitude: number | null = null;
  longitude: number | null = null;
  settings: StoreSettings['settings'] = { name: '', delivery: true, takeaway: false, dineIn: false };
  separateHours = false;
  hours: HoursGroup[] = [];
  zones: DeliveryZone[] = [];
  selectedZone = 0;
  zonesVisited = false;
  boundaries: { points: MapPoint[]; active: boolean }[] = [];
  step = 0;
  loading = false;
  saving = false;
  loaded = false;

  constructor() { this.load(); }

  get hourModes(): { key: HoursMode; label: string }[] {
    const settings = this.settingsForSave;
    const enabled = this.methods.filter(method => settings[method.key]);
    return this.separateHours && enabled.length ? enabled : [{ key: 'all', label: 'Store hours' }];
  }

  private get settingsForSave(): StoreSettings['settings'] {
    return { ...this.settings, delivery: this.zones.some(zone => zone.areas?.length || zone.boundary.length >= 3) };
  }

  get zone(): DeliveryZone | undefined {
    return this.zones[this.selectedZone];
  }

  private refreshBoundaries() {
    this.boundaries = this.zones.map((zone, index) => ({ points: zone.boundary, active: this.selectedZone === index }));
  }

  load() {
    this.loading = true;
    this.api.get().pipe(takeUntilDestroyed(this.destroy), finalize(() => this.loading = false)).subscribe({
      next: data => {
        if (data.address) this.address = data.address;
        this.latitude = this.address.position?.lat ?? null;
        this.longitude = this.address.position?.lng ?? null;
        this.settings = data.settings.name ? data.settings : this.settings;
        this.separateHours = data.separateHours;
        this.hours = data.hours;
        this.zones = data.zones.map(({ area, ...zone }) => ({
          ...zone,
          areas: zone.areas ?? (area ? [area] : []),
        }));
        this.refreshBoundaries();
        this.loaded = true;
      },
      error: () => showFeedback('Store settings could not be loaded.', 'error'),
    });
  }

  pickStore(point: MapPoint) {
    this.latitude = point.lat;
    this.longitude = point.lng;
    this.address.position = point;
  }

  updatePosition() {
    if (this.latitude !== null && this.longitude !== null &&
        Math.abs(this.latitude) <= 90 && Math.abs(this.longitude) <= 180) {
      this.pickStore({ lat: this.latitude, lng: this.longitude });
    } else {
      this.address.position = null;
    }
  }

  groups(mode: HoursMode) { return this.hours.filter(group => group.mode === mode); }

  addHours(mode: HoursMode) {
    const days = this.days.map((_, day) => day).filter(day => !this.dayUsed(mode, day));
    if (!days.length) {
      showFeedback('Unassign a day from an existing group before adding another schedule.', 'info');
      return;
    }
    this.hours.push({ mode, days, opens: '09:00', closes: '22:00', reopens: null, finalClose: null });
  }

  dayUsed(mode: HoursMode, day: number, except?: HoursGroup) {
    return this.hours.some(group => group !== except && group.mode === mode && group.days.includes(day));
  }

  toggleDay(group: HoursGroup, day: number, enabled: boolean) {
    group.days = enabled ? [...group.days, day] : group.days.filter(value => value !== day);
  }

  removeHours(group: HoursGroup) {
    this.hours = this.hours.filter(row => row !== group);
  }

  toggleSplit(group: HoursGroup, enabled: boolean) {
    group.reopens = enabled ? '14:00' : null;
    group.finalClose = enabled ? '22:00' : null;
  }

  addZone() {
    this.zones.push({ name: '', boundary: [], areas: [], minimumOrder: 0, deliveryCharge: 0 });
    this.selectZone(this.zones.length - 1);
  }

  selectZone(index: number) {
    this.selectedZone = index;
    this.refreshBoundaries();
  }

  async removeZone() {
    const zone = this.zone;
    if (!zone || !await confirmAction('Remove this delivery zone from the draft?', 'Remove delivery zone?', 'Remove') || this.destroy.destroyed) return;
    const index = this.zones.indexOf(zone);
    if (index < 0) return;
    this.zones.splice(index, 1);
    this.selectZone(Math.max(0, index - 1));
  }

  selectArea(area: ZoneArea) {
    const zone = this.zone;
    if (!zone || this.saving) return;
    if (this.zones.some(other => other.areas?.some(selected => selected.placeId === area.placeId))) {
      showFeedback('That area is already assigned to another zone.', 'warning');
      return;
    }
    if ((zone.areas?.length ?? 0) >= 50) {
      showFeedback('A zone can contain up to 50 areas.', 'warning');
      return;
    }
    zone.areas = [...(zone.areas ?? []), area];
    zone.boundary = [];
    this.refreshBoundaries();
  }

  removeArea(placeId: string) {
    if (this.zone && !this.saving) {
      this.zone.areas = this.zone.areas?.filter(area => area.placeId !== placeId) ?? [];
    }
  }
  goTo(step: number) {
    this.step = step;
    if (step === 2) this.zonesVisited = true;
  }

  save() {
    if (!this.loaded || this.saving) return;
    const modes = this.hourModes.map(mode => mode.key);
    const data: StoreSettings = {
      address: this.address,
      settings: this.settingsForSave,
      separateHours: modes[0] !== 'all',
      hours: this.hours.filter(group => modes.includes(group.mode)),
      zones: this.zones,
    };
    this.saving = true;
    this.api.save(data).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.saving = false)).subscribe({
      next: () => showFeedback('Store settings saved.'),
      error: response => {
        const message = response.error?.title || response.error?.detail;
        showFeedback(typeof message === 'string' ? message : 'Store settings could not be saved.', 'error');
      },
    });
  }
}
