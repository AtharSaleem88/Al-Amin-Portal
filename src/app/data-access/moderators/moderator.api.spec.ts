import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@core/config/runtime-config';
import { ModeratorApi } from './moderator.api';

describe('ModeratorApi', () => {
  it('uses PUT to grant and DELETE to revoke the named permission', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
      ],
    });
    const api = TestBed.inject(ModeratorApi);
    const http = TestBed.inject(HttpTestingController);
    const url = '/api/admin/moderators/staff-id/permissions/fulfillment.read';
    api.grant('staff-id', 'fulfillment.read').subscribe();
    const grant = http.expectOne(url);
    expect(grant.request.method).toBe('PUT');
    grant.flush(null, { status: 204, statusText: 'No Content' });
    api.revoke('staff-id', 'fulfillment.read').subscribe();
    const revoke = http.expectOne(url);
    expect(revoke.request.method).toBe('DELETE');
    revoke.flush(null, { status: 204, statusText: 'No Content' });
    http.verify();
  });
});
