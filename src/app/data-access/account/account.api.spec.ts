import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@core/config/runtime-config';
import { AccountApi } from './account.api';

describe('AccountApi', () => {
  it('posts the backend sign-in DTO to the configured API', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/test/api', cdnBaseUrl: null } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const body = { email: 'staff@example.test', password: null, rememberMe: false };
    TestBed.inject(AccountApi).signIn(body).subscribe();
    const request = http.expectOne('/test/api/Account/Login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush({});
    http.verify();
  });
});
