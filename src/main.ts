/// <reference types="@angular/localize" />

import { APP_CONFIG, loadRuntimeConfig } from './app/core/config/runtime-config';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import 'iconify-icon'

loadRuntimeConfig()
  .then(config => bootstrapApplication(AppComponent, {
    providers: [...appConfig.providers, { provide: APP_CONFIG, useValue: config }],
  }))
  .catch((err) => console.error(err));
