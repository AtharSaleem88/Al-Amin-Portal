import { DecimalPipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { NgbActiveModal, NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { provideStore } from '@ngrx/store';
import { provideToastr } from 'ngx-toastr';
import { APP_CONFIG } from '@core/config/runtime-config';
import { rootReducer } from '../app/store';

export const portalSmokeProviders = [
  provideRouter([]),
  provideStore(rootReducer),
  provideHttpClient(),
  provideHttpClientTesting(),
  provideNoopAnimations(),
  provideToastr({}),
  NgbActiveModal,
  NgbActiveOffcanvas,
  DecimalPipe,
  { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api', cdnBaseUrl: null } },
];
