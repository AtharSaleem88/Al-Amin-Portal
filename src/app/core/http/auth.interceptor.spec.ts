import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthenticationService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/runtime-config';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let auth: { session: string | null; logout: jasmine.Spy };
  let navigate: jasmine.Spy;

  beforeEach(() => {
    auth = { session: 'unit-test-token', logout: jasmine.createSpy('logout') };
    auth.logout.and.callFake(() => { auth.session = null; });
    navigate = jasmine.createSpy('navigate').and.resolveTo(true);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthenticationService, useValue: auth },
        { provide: Router, useValue: { url: '/orders/list', navigate } },
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
  });

  afterEach(() => http.verify());

  it('only sends the bearer token to authenticated backend requests', () => {
    for (const [url, bearer] of [
      ['/api/Order', 'Bearer unit-test-token'],
      ['/api/Account/Login', null],
      ['https://r2.example.test/upload', null],
      ['/api-cache/private', null],
    ] as const) {
      client.get(url).subscribe();
      const request = http.expectOne(url);
      expect(request.request.headers.get('Authorization')).toBe(bearer);
      request.flush({});
    }
  });

  it('expires a session once when concurrent backend requests reject the same token', () => {
    const ignoreError = { error: () => undefined };
    client.get('/api/Order').subscribe(ignoreError);
    client.get('/api/Staff').subscribe(ignoreError);
    for (const url of ['/api/Order', '/api/Staff']) {
      http.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });
    }

    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledOnceWith(['/auth/signin'], {
      queryParams: { returnUrl: '/orders/list', expired: true },
    });
  });
});
