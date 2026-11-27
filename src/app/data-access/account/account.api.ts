import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';
import type { ApplicationUserDetail, SignInRequest } from './account.models';

@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  signIn(request: SignInRequest) {
    return this.http.post<ApplicationUserDetail>(this.config.apiBaseUrl + '/Account/Login', request);
  }
}
