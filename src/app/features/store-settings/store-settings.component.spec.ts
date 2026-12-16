import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { portalSmokeProviders } from '../../../testing/portal-smoke-providers';
import Swal from 'sweetalert2';
import { StoreSettingsComponent } from './store-settings.component';

describe('StoreSettingsComponent', () => {
  it('saves the map pin, split hours and selected delivery area through the admin API', () => {
    TestBed.configureTestingModule({ imports: [StoreSettingsComponent], providers: portalSmokeProviders });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(StoreSettingsComponent);
    const component = fixture.componentInstance;
    const fire = spyOn(Swal, 'fire').and.stub();

    http.expectOne('/api/store-settings').flush({
      address: null,
      settings: { name: '', delivery: false, takeaway: false, dineIn: false },
      separateHours: false,
      hours: [],
      zones: [],
    });
    fixture.detectChanges();
    component.settings.name = 'Al-Amin';
    component.address.street = 'Main Street';
    component.address.area = 'Lahore';
    component.pickStore({ lat: 31.4, lng: 74.2 });
    component.addHours('all');
    component.hours[0].closes = '12:00';
    component.toggleSplit(component.hours[0], true);

    component.goTo(2);
    component.addZone();
    component.zones[0].name = 'Central';
    component.selectArea({ placeId: 'central-area-id', name: 'Central, Lahore' });
    component.selectArea({ placeId: 'west-area-id', name: 'West, Lahore' });
    component.selectArea({ placeId: 'removed-area-id', name: 'East, Lahore' });
    component.removeArea('removed-area-id');
    fixture.detectChanges();
    const zoneMap = fixture.nativeElement.querySelector('app-store-map');
    component.goTo(1);
    fixture.detectChanges();
    component.goTo(2);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-store-map')).toBe(zoneMap);
    component.save();

    const request = http.expectOne({ method: 'PUT', url: '/api/store-settings' });
    expect(request.request.body.address.position).toEqual({ lat: 31.4, lng: 74.2 });
    expect(request.request.body.hours[0].reopens).toEqual('14:00');
    expect(request.request.body.zones[0].areas.map((area: { placeId: string }) => area.placeId))
      .toEqual(['central-area-id', 'west-area-id']);
    expect(request.request.body.zones[0].boundary).toEqual([]);
    request.flush(request.request.body);
    expect(fire).toHaveBeenCalledWith(jasmine.objectContaining({ text: 'Store settings saved.' }));
    http.verify();
  });
});
