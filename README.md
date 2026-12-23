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

Start the local backend with its HTTPS profile, then run `npm ci` and `npm start`. The portal uses `/api` from `public/app-config.json`. The Angular development proxy sends those requests to `https://localhost:44360`. Sign in with your development account.

Run `npm run build:staging` or `npm run build:prod`. Set `apiBaseUrl` (including the API path) and `cdnBaseUrl` in the deployed `app-config.json`. For cross-origin API deployment, add the exact portal origin to the backend CORS allowlist. For a same-origin deployment, serve or reverse proxy `/api` on the portal origin. Keep credentials out of runtime configuration.

In **Image Gallery → Categories → Manage images**, select a JPEG, PNG or WebP up to 10 MiB, or use **Save URL** with an existing image under `https://images.al-aminhypermart.com/Category/`. File uploads use the uppercase category name and the saved image extension. A PNG for Beverages is stored as `BEVERAGES.png`. Replacements use a new URL query version to refresh cached previews. The API updates the selected active category in the database configured by `ConnectionStrings:ALAmin`. The gallery and open preview update from the saved response.

### Landing page sections

The portal loads section settings and source options from `GET /api/landing-page/layout`. An administrator saves the ordered array with `PUT /api/landing-page/sections`. Each entry has a `title`, `categoryId`, nullable `subcategoryId`, and `productIds`: up to ten products from that source, in display order. The product picker searches `GET /api/landing-page/products`. The fixed Al-Amin Own Products section saves up to ten product IDs with `PUT /api/landing-page/own-products`, and the storefront reads them from `GET /api/landing-page/own-products`. Apply the `AddLandingPageLayout` migration before enabling the editor.

The storefront reads `GET /api/landing-page/sections` for the saved titles, source IDs, and active products in display order. A section with chosen products shows only those that customers can currently see. A section with none left, or none chosen, shows the first products by name. The endpoint returns up to 24 products per section by default. The optional `productsPerSection` query parameter accepts 1 through 100.

### Store category images on the CDN during development

The standalone **Image Gallery** at `/image-gallery` opens on Categories, followed by Subcategories and Products. Categories and subcategories use saved database image references. Products are listed from the product records, so every product appears and those without a working image show a placeholder. Replacing a product image writes to the production IIS `Product` directory, with URLs under `https://images.al-aminhypermart.com/Product/`. Set `FileStorage__ProductCdnRootPath` to the physical Product directory if it differs from the sibling of the Category directory. The IIS API identity needs read and Modify access. Local development forwards product image replacement to production using the scoped image relay.

Keep the portal on `/api` and the local backend in `Development`. The local backend calls the existing production route `PUT /api/categories/{id}/image?uploadOnly=true` over HTTPS, then saves the returned CDN URL in the named local database configured by `ConnectionStrings:ALAmin`. In upload-only mode the production API only validates, optimizes and publishes the image in its uploaded format. **Save URL** works independently of the relay.

1. Generate a dedicated RSA signing key pair of at least 2048 bits. Store the private PKCS#8 PEM in a protected directory readable by the local API identity. Copy only the public PEM (SPKI) to a path readable by the production `Sparedy` app pool. Use a key pair dedicated to category uploads.
2. Deploy the updated production API and set `FileStorage__CategoryUploadRelay__VerificationPublicKeyPath` to the public PEM path. Keep `FileStorage__CategoryCdnRootPath=C:\inetpub\wwwroot\MediaStorage\AlAmin\Category` and the folder permissions described below. Recycle `Sparedy` after configuring the public key.
3. Configure the local backend through .NET user secrets or process environment variables. Set `FileStorage:CategoryUploadRelay:ProductionApiBaseUrl` to `https://api.al-aminhmb.com/api` and `FileStorage:CategoryUploadRelay:SigningPrivateKeyPath` to the absolute local path of the private PEM. Restart the local backend. Keep the signing key and these settings out of the Angular bundle and source control.

The relay uses a separate RSA-signed token valid for 60 seconds with a category ID and upload-only purpose. The production API requires an ordinary administrator token for category database updates. A relay token cannot use the normal upload mode or **Save URL**. Keep the existing HTTPS binding and Cloudflare path. This flow uses the existing IIS HTTPS endpoint.

### Publish category image support to IIS

1. Build the API with `dotnet publish SparedyAPI/SparedyAPI.csproj -c Release -o <staging-directory>` from the backend checkout. Build the portal with `npm run build`. In the published portal's `app-config.json`, set `apiBaseUrl` to `https://api.al-aminhmb.com/api` unless the deployed portal already routes `/api` to production.
2. On the production server, confirm `Sparedy-Backend` runs under the `Sparedy` application pool. In its ASP.NET Core Module environment variables, set `ASPNETCORE_ENVIRONMENT=Production` and `FileStorage__CategoryCdnRootPath=C:\inetpub\wwwroot\MediaStorage\AlAmin\Category`. Preserve the existing Al-Amin database and JWT settings. Keep these site-specific values in the site's configuration when replacing the published files.
3. Set `Cors__AngularOrigins__0` to the deployed portal's exact origin, including the scheme and any nondefault port. If it is already listed, no additional entry is required. Add further approved origins with consecutive indexes. `http://localhost:4200` and `https://localhost:4200` are already allowed. Request origins contain no path or trailing slash.
4. Confirm that `AlAminMedia` serves `/Category/` from that physical folder. In IIS MIME Types, ensure `.webp` maps to `image/webp`. From an elevated PowerShell on **that server**, grant `Modify` to the API app pool and `Read & execute` to the media app pool, scoped to the category folder:

   ```powershell
   $categoryPath = 'C:\inetpub\wwwroot\MediaStorage\AlAmin\Category'
   icacls $categoryPath /grant 'IIS AppPool\Sparedy:(OI)(CI)(M)' 'IIS AppPool\AlAminMedia:(OI)(CI)(RX)'
   ```

   If IIS request filtering has a custom request limit, allow at least 10,551,296 bytes for the multipart request. The API still enforces a 10 MiB image limit.
5. Publish the staged API files to `Sparedy-Backend`, recycle the `Sparedy` pool, and deploy the configured Angular browser output. No database migration is required.
6. With approval to change the data, sign in to the deployed API from each portal origin and upload to a designated test category. Check that the API returns a new CDN URL, the category-named file exists in the IIS category folder, and the public URL returns the expected image MIME type. Replace it again and confirm the URL version changes. Verify **Save URL** separately using an existing CDN image.

### Store configuration

Open **Operations → Store Configuration** as an administrator. Enter the store's address and pin, set opening hours in Asia/Karachi time, and select one or more Google Maps areas for each delivery zone. Delivery is enabled once at least one zone has coverage. Existing separate schedules can still be edited. Days without a schedule are closed. If zones overlap, the delivery quote uses the first matching zone in the saved list.

1. Set `googleMapsBrowserKey` in the Git-ignored `public/app-config.local.json` for local development or in the deployed `app-config.json` for production. Enable Maps JavaScript API and Geocoding API in a billing-enabled Google Cloud project. Restrict the browser key to those APIs and the intended portal referrers. See the [Google Maps JavaScript setup guide](https://developers.google.com/maps/documentation/javascript/load-maps-js-api) and [geocoding guide](https://developers.google.com/maps/documentation/javascript/geocoding).
2. Apply the `AddStoreConfiguration` migration to the intended Al-Amin database before using the editor. From the backend's `SparedyAPI` folder, use `dotnet ef database update 20261217090000_AddStoreConfiguration --project ../Sparedy.Data --startup-project .` after confirming which database the design-time configuration points to.
3. The portal uses `GET /api/store-settings` and `PUT /api/store-settings` with an Admin session. The signed-in delivery quote endpoint is `GET /api/store-settings/delivery-quote?latitude=31.4&longitude=74.2&subtotal=1000`. For area-based zones the API reverse-geocodes the submitted coordinates and matches Google place IDs in saved zone order. It checks the minimum order and returns the customer delivery charge. Legacy polygon-based zones remain eligible until replaced with an area.

4. Configure a separate backend Geocoding API key using "GoogleMaps:GeocodingServerKey" in .NET user secrets or "GoogleMaps__GeocodingServerKey" in the deployment environment. Restrict it to the Geocoding API and the backend's outbound IP. The delivery quote returns HTTP 503 when Google area lookup is unavailable.

### Add a feature

1. Identify the backend controller, DTO, and authorization policy.
2. Add a typed resource client in `src/app/data-access`.
3. Add standalone pages, form logic, and feature-local UI under `src/app/features`.
4. Register lazy routes and the permissions metadata for the screen.
5. Add HTTP and screen tests covering calls, failure states, and mutations.
6. Run the build, lint, and tests, and document missing contracts in [Backend gaps](docs/backend-gaps.md).
