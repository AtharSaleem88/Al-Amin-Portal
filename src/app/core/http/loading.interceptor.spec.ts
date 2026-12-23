import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { switchMap } from 'rxjs';
import { APP_CONFIG } from '@core/config/runtime-config';
import { currentLoaderMode, loaderMode } from './loader-mode';
import { loadingInterceptor } from './loading.interceptor';
import { RequestLoadingService } from './request-loading.service';

describe('loadingInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let loading: RequestLoadingService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([loadingInterceptor])),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    loading = TestBed.inject(RequestLoadingService);
  });

  afterEach(() => http.verify());

  it('covers the page during a slow API request and clears after it succeeds', fakeAsync(() => {
    client.get('/api/orders').subscribe();
    tick(119);
    expect(loading.mode()).toBe('none');
    tick(1);
    expect(loading.mode()).toBe('screen');
    tick(500);
    http.expectOne('/api/orders').flush({});
    tick(80);
    expect(loading.mode()).toBe('none');
  }));

  it('does not flash for a quick request', fakeAsync(() => {
    client.get('/api/orders').subscribe();
    tick(100);
    http.expectOne('/api/orders').flush({});
    tick(500);
    expect(loading.mode()).toBe('none');
  }));

  it('clears after a failed or cancelled request', fakeAsync(() => {
    client.get('/api/orders').subscribe({ error: () => undefined });
    tick(500);
    expect(loading.mode()).toBe('screen');
    http.expectOne('/api/orders').flush(null, { status: 500, statusText: 'Failed' });
    tick(80);
    expect(loading.mode()).toBe('none');

    const request = client.get('/api/orders').subscribe();
    tick(500);
    expect(loading.mode()).toBe('screen');
    request.unsubscribe();
    tick(80);
    expect(loading.mode()).toBe('none');
    expect(http.expectOne('/api/orders').cancelled).toBeTrue();
  }));

  it('waits for every request and stays on between chained ones', fakeAsync(() => {
    client.get('/api/a').pipe(switchMap(() => client.get('/api/b'))).subscribe();
    client.get('/api/c').subscribe();
    tick(500);
    http.expectOne('/api/c').flush({});
    http.expectOne('/api/a').flush({});
    tick(500);
    expect(loading.mode()).toBe('screen');
    http.expectOne('/api/b').flush({});
    tick(80);
    expect(loading.mode()).toBe('none');
  }));

  it('keeps the chosen loader for chained requests, and only for them', fakeAsync(() => {
    client.get('/api/a').pipe(
      switchMap(() => client.get('/api/b')), loaderMode('none'),
    ).subscribe(() => client.get('/api/c').subscribe());
    expect(currentLoaderMode()).toBe('screen');
    tick(500);
    http.expectOne('/api/a').flush({});
    tick(500);
    expect(loading.mode()).toBe('none');
    http.expectOne('/api/b').flush({});
    tick(500);
    expect(loading.mode()).toBe('screen');
    http.expectOne('/api/c').flush({});
    tick(500);
  }));

  it('uses the corner for a search, and lets a page load take over', fakeAsync(() => {
    client.get('/api/search').pipe(loaderMode('corner')).subscribe();
    tick(500);
    expect(loading.mode()).toBe('corner');
    client.get('/api/page').subscribe();
    tick(500);
    expect(loading.mode()).toBe('screen');
    http.expectOne('/api/page').flush({});
    tick(80);
    expect(loading.mode()).toBe('corner');
    http.expectOne('/api/search').flush({});
    tick(500);
    expect(loading.mode()).toBe('none');
  }));

  it('stops blocking the page when a request hangs', fakeAsync(() => {
    const request = client.get('/api/orders').subscribe();
    tick(20_500);
    expect(loading.mode()).toBe('corner');
    request.unsubscribe();
    tick(500);
    expect(loading.mode()).toBe('none');
    http.expectOne('/api/orders');
  }));

  it('ignores requests outside the API', fakeAsync(() => {
    client.get('https://images.example.test/a.json').subscribe();
    tick(500);
    expect(loading.mode()).toBe('none');
    http.expectOne('https://images.example.test/a.json').flush({});
  }));
});
