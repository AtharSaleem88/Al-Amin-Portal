# Al-Amin Portal

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 18.0.3.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Backend integration

The portal uses standalone Angular features. Cross-feature dependencies belong in shared code or data-access.

- `src/app/core/{auth,config,http}` handles browser sessions, runtime configuration, and API authentication.
- `src/app/data-access/{account,categories,brands,products}` holds typed HTTP clients.
- `src/app/features` contains lazy routes and screens. Migrated catalog and product pages are in their feature's `pages` folder.
- `src/app/shared` holds cross-feature UI and utilities.

Start the backend with your local HTTPS profile, run `npm ci`, then run `npm start`. Angular proxies `/api` to the HTTPS target in `proxy.conf.json`. Use port 44360 with the current local profile, or change the proxy to port 7035 when using the backend project HTTPS profile. Use a backend admin account for testing. The access token is in memory and a page reload requires sign-in. The backend enforces access. UI role checks control visibility only.

Run `npm run build:staging` or `npm run build:prod`. Set `apiBaseUrl` (including the API path) and `cdnBaseUrl` in the deployed `app-config.json`. For cross-origin API deployment, add the exact portal origin to the backend CORS allowlist. For a same-origin deployment, serve or reverse proxy `/api` on the portal origin. Keep credentials out of runtime configuration.

### Add a feature

1. Identify the backend controller, DTO, and authorization policy.
2. Add a typed resource client in `src/app/data-access`.
3. Add standalone pages, form logic, and feature-local UI under `src/app/features`.
4. Register lazy routes and the permissions metadata for the screen.
5. Add HTTP and screen tests covering calls, failure states, and mutations.
6. Run the build, lint, and tests, and document missing contracts in [Backend gaps](docs/backend-gaps.md).
