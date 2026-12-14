/// <reference types="@angular/localize" />

import { APP_CONFIG, loadRuntimeConfig } from './app/core/config/runtime-config';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import 'iconify-icon'

const chartWindow = window as Window & { Apex?: { colors?: string[] } };
chartWindow.Apex = {
  ...chartWindow.Apex,
  colors: ['#53174D', '#F89C24', '#9F85BD', '#290E28'],
};

loadRuntimeConfig()
  .then(config => bootstrapApplication(AppComponent, {
    providers: [...appConfig.providers, { provide: APP_CONFIG, useValue: config }],
  }))
  .then(() => {
    const splash = document.getElementById('splash-screen');
    if (!splash) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      splash.remove();
      return;
    }

    splash.style.pointerEvents = 'none';
    splash.setAttribute('aria-hidden', 'true');
    const fade = splash.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 240,
      easing: 'ease-out',
      fill: 'forwards',
    });
    void fade.finished.then(() => splash.remove(), () => splash.remove());
  })
  .catch(error => {
    console.error(error);
    const splash = document.getElementById('splash-screen');
    const message = document.getElementById('splash-message');
    const retry = document.getElementById('splash-retry');
    if (!splash || !message || !retry) return;

    splash.setAttribute('data-failed', '');
    message.textContent = 'Al-Amin Portal could not load.';
    retry.hidden = false;
    retry.addEventListener('click', () => window.location.reload(), { once: true });
  });
