import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthenticationService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/runtime-config';
import { authInterceptor } from '@core/http/auth.interceptor';
import { CategoryApi } from './category.api';

describe('CategoryApi', () => {
  it('uploads to the configured remote API with the bearer token and explicit CDN mode', () => {
    const apiBaseUrl = 'https://api.example.test/api';
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(),
      { provide: APP_CONFIG, useValue: { apiBaseUrl, cdnBaseUrl: null } },
      { provide: AuthenticationService, useValue: { session: 'test-token' } },
      { provide: Router, useValue: {} },
    ] });
    const api = TestBed.inject(CategoryApi);
    const http = TestBed.inject(HttpTestingController);
    const file = new File(['sample'], 'category.png', { type: 'image/png' });
    const url = 'https://images.al-aminhypermart.com/Category/new.webp';
    let saved: string | undefined;

    api.replaceImage('category-id', file).subscribe(response => { saved = response.cdnImageUrl; });
    const request = http.expectOne({ method: 'PUT', url: apiBaseUrl + '/categories/category-id/image?storage=cdn' });
    expect(request.request.body.get('file')).toBe(file);
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({ cdnImageUrl: url });
    expect(saved).toBe(url);
    http.verify();
  });

  it('saves an image URL for the selected category', () => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
    ] });
    const http = TestBed.inject(HttpTestingController);
    const url = 'https://images.al-aminhypermart.com/Category/BEVERAGES.png';
    TestBed.inject(CategoryApi).setImageUrl('category-id', url).subscribe();
    const request = http.expectOne({ method: 'PUT', url: '/api/categories/category-id/image-url' });
    expect(request.request.body).toEqual({ url });
    request.flush({ cdnImageUrl: url });
    http.verify();
  });
});
