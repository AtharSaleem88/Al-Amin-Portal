import { AfterViewInit, Component, DestroyRef, ElementRef, OnChanges, inject, input, output, signal, viewChild } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';
import { showFeedback } from '@shared/utils/save-alert';
import { MapPoint, ZoneArea } from './store-settings.api';

interface LatLng { toJSON(): MapPoint }
interface GeocodeResult {
  place_id: string;
  formatted_address: string;
  types: string[];
  partial_match?: boolean;
  geometry: { location: LatLng };
}
interface MapHandle {
  panTo(point: MapPoint): void;
  setZoom(value: number): void;
  addListener(event: 'click', callback: (event: { latLng: LatLng | null }) => void): { remove(): void };
}
interface Overlay { setMap(map: MapHandle | null): void }
interface MapsApi {
  Map: new (host: HTMLElement, options: { center: MapPoint; zoom: number; fullscreenControl: boolean; streetViewControl: boolean; mapTypeControl: boolean }) => MapHandle;
  Circle: new (options: { map: MapHandle; center: MapPoint; radius: number; fillColor: string; fillOpacity: number; strokeColor: string; clickable: boolean }) => Overlay;
  Polygon: new (options: { map: MapHandle; paths: MapPoint[]; strokeColor: string; fillColor: string; fillOpacity: number; clickable: boolean }) => Overlay;
  Geocoder: new () => { geocode(request: { address: string; region: string; componentRestrictions?: { country: string } }): Promise<{ results: GeocodeResult[] }> };
}
type MapsWindow = Window & { google?: { maps: MapsApi }; alAminMapsReady?: () => void; gm_authFailure?: () => void };
let mapsPromise: Promise<MapsApi> | undefined;

function loadMaps(key: string): Promise<MapsApi> {
  const browser = window as MapsWindow;
  return mapsPromise ??= new Promise<MapsApi>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      script.remove();
      reject(new Error('Google Maps could not be loaded.'));
    };
    browser.gm_authFailure = () => window.dispatchEvent(new Event('al-amin-maps-auth-failure'));
    browser.alAminMapsReady = () => browser.google ? resolve(browser.google.maps) : fail();
    script.src = 'https://maps.googleapis.com/maps/api/js?' + new URLSearchParams({
      key, callback: 'alAminMapsReady', loading: 'async', v: 'quarterly', region: 'PK',
    });
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  }).catch(error => {
    mapsPromise = undefined;
    throw error;
  });
}

@Component({
  selector: 'app-store-map',
  host: { '[class.area-picker]': 'areaPicker()' },
  template: `
    <div #host class="map" [hidden]="!!problem() || !key" aria-label="Google Maps location editor"></div>
    @if (areaPicker() && selectedAreas().length) {
      <ul class="area-chips" aria-label="Selected delivery areas">
        @for (area of selectedAreas(); track area.placeId) {
          <li>
            <span>{{ area.name }}</span>
            <button type="button" [attr.aria-label]="'Remove ' + area.name" (click)="areaRemoved.emit(area.placeId)">×</button>
          </li>
        }
      </ul>
    }
    @if (key && !problem()) {
      @if (searchable() || areaPicker()) {
        <form class="d-flex gap-2 mb-3" (submit)="search($event, lookup.value)">
          <input #lookup class="form-control" type="search" [placeholder]="areaPicker() ? 'Select Area · search by neighborhood' : 'Search a location in Pakistan'" [attr.aria-label]="areaPicker() ? 'Search delivery areas' : 'Search Google Maps'" required>
          <button class="btn btn-outline-primary" [disabled]="!ready() || searching()">Search</button>
        </form>
        @if (areaPicker() && areaResults().length && resultsZone() === activeZone()) {
          <div class="list-group mb-3 area-results" aria-label="Matching areas">
            @for (result of areaResults(); track result.place_id) {
              <button class="list-group-item list-group-item-action" type="button"
                [disabled]="isSelected(result.place_id)" (click)="chooseArea(result)">
                {{ result.formatted_address }}
                @if (isSelected(result.place_id)) { <span class="ms-1">✓</span> }
              </button>
            }
          </div>
        }
      }
      @if (!ready()) { <p role="status">Loading Google Maps…</p> }
    }
    @if (problem()) { <p class="map-message mb-0" role="status">{{ problem() }}</p> }
  `,
  styles: `
    :host { display: flex; flex-direction: column; }
    .map, .map-message { border: 1px solid var(--bs-border-color); border-radius: .75rem; }
    .map { height: clamp(18rem, 50vh, 34rem); order: 1; }
    :host(.area-picker) .map { order: -1; margin-bottom: 1rem; }
    .map-message { padding: 1rem; }
    .area-results { max-height: 16rem; overflow: auto; }
    .area-chips { display: flex; flex-wrap: wrap; gap: .45rem; padding: 0; list-style: none; }
    .area-chips li { display: inline-flex; align-items: center; gap: .4rem; max-width: 100%; padding-inline-start: .6rem; border-radius: .4rem; background: var(--bs-primary-bg-subtle); }
    .area-chips span { min-width: 0; overflow-wrap: anywhere; }
    .area-chips button { border: 0; background: transparent; color: inherit; min-width: 2rem; min-height: 2rem; }
  `,
})
export class StoreMapComponent implements AfterViewInit, OnChanges {
  readonly position = input<MapPoint | null>(null);
  readonly landmark = input<MapPoint | null>(null);
  readonly boundaries = input<{ points: MapPoint[]; active: boolean }[]>([]);
  readonly searchable = input(false);
  readonly areaPicker = input(false);
  readonly activeZone = input<object | undefined>(undefined);
  readonly selectedAreas = input<readonly ZoneArea[]>([]);
  readonly picked = output<MapPoint>();
  readonly areaPicked = output<ZoneArea>();
  readonly areaRemoved = output<string>();
  readonly areaResults = signal<GeocodeResult[]>([]);
  readonly resultsZone = signal<object | undefined>(undefined);
  readonly key = inject(APP_CONFIG).googleMapsBrowserKey;
  readonly problem = signal(this.key ? '' : 'Google Maps is unavailable. Configure the Maps browser key.');
  readonly ready = signal(false);
  readonly searching = signal(false);
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly destroy = inject(DestroyRef);
  private api?: MapsApi;
  private map?: MapHandle;
  private overlays: Overlay[] = [];
  private lastPosition?: MapPoint | null;

  async ngAfterViewInit() {
    if (!this.key) return;
    const authFailure = () => this.problem.set('Google Maps could not authenticate. Check the browser key, API access and website restrictions.');
    window.addEventListener('al-amin-maps-auth-failure', authFailure);
    this.destroy.onDestroy(() => window.removeEventListener('al-amin-maps-auth-failure', authFailure));
    try {
      this.api = await loadMaps(this.key);
      if (this.destroy.destroyed) return;
      const position = this.landmark() ?? this.position();
      this.map = new this.api.Map(this.host().nativeElement, {
        center: position ?? { lat: 31.45, lng: 74.31 },
        zoom: position ? 15 : 12,
        fullscreenControl: true,
        streetViewControl: false,
        mapTypeControl: false,
      });
      this.lastPosition = position;
      const listener = this.map.addListener('click', event => {
        if (event.latLng) this.picked.emit(event.latLng.toJSON());
      });
      this.destroy.onDestroy(() => {
        listener.remove();
        this.overlays.forEach(overlay => overlay.setMap(null));
      });
      this.ready.set(true);
      this.renderOverlays();
    } catch {
      if (!this.destroy.destroyed) this.problem.set('Google Maps could not load. Check your connection or enter coordinates manually.');
    }
  }

  ngOnChanges() {
    const position = this.landmark() ?? this.position();
    if (this.map && position && (position.lat !== this.lastPosition?.lat || position.lng !== this.lastPosition?.lng)) {
      this.map.panTo(position);
    }
    this.lastPosition = position;
    this.renderOverlays();
  }

  async search(event: Event, address: string) {
    event.preventDefault();
    if (!this.api || this.searching() || !address.trim()) return;
    this.searching.set(true);
    this.areaResults.set([]);
    this.resultsZone.set(this.activeZone());
    try {
      const { results } = await new this.api.Geocoder().geocode({
        address: address.trim(), region: 'pk', componentRestrictions: { country: 'PK' },
      });
      if (this.destroy.destroyed) return;
      if (this.areaPicker()) {
        const areas = results.filter(result => !result.partial_match && result.types.some(type =>
          type === 'neighborhood' || type === 'locality' || type === 'colloquial_area' || type.startsWith('sublocality')));
        this.areaResults.set(areas);
        if (!areas.length) showFeedback('No matching area found. Try the neighborhood and city name.', 'warning');
        return;
      }
      const location = results[0]?.geometry.location;
      if (!location) throw new Error('Location not found');
      this.picked.emit(location.toJSON());
      this.map?.setZoom(16);
    } catch {
      if (!this.destroy.destroyed) showFeedback('Location could not be found. Try a more specific address or select it on the map.', 'warning');
    } finally {
      if (!this.destroy.destroyed) this.searching.set(false);
    }
  }

  chooseArea(result: GeocodeResult) {
    this.areaPicked.emit({ placeId: result.place_id, name: result.formatted_address });
    this.map?.panTo(result.geometry.location.toJSON());
    this.map?.setZoom(15);
  }

  isSelected(placeId: string) {
    return this.selectedAreas().some(area => area.placeId === placeId);
  }

  private renderOverlays() {
    if (!this.map || !this.api) return;
    this.overlays.forEach(overlay => overlay.setMap(null));
    this.overlays = [];
    const position = this.position();
    const landmark = this.landmark();
    if (position) {
      this.overlays.push(new this.api.Circle({
        map: this.map, center: position, radius: 22, fillColor: '#53174d', fillOpacity: 1,
        strokeColor: '#ffffff', clickable: false,
      }));
    }
    if (landmark) {
      this.overlays.push(new this.api.Circle({
        map: this.map, center: landmark, radius: 22, fillColor: '#f89c24', fillOpacity: 1,
        strokeColor: '#ffffff', clickable: false,
      }));
    }
    for (const { points, active } of this.boundaries()) {
      const color = active ? '#53174d' : '#9d86b9';
      if (points.length) {
        for (const point of active ? points : []) {
          this.overlays.push(new this.api.Circle({
            map: this.map, center: point, radius: 12, fillColor: color, fillOpacity: 1,
            strokeColor: '#ffffff', clickable: false,
          }));
        }
        this.overlays.push(new this.api.Polygon({
          map: this.map, paths: points, strokeColor: color, fillColor: color, fillOpacity: .24, clickable: false,
        }));
      }
    }
  }
}
