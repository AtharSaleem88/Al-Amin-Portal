# Staff and admin order notifications

The portal bell uses GET /api/OrderNotifications, protected by the existing orders.view policy. It returns the latest 50 committed orders using a no-tracking projection. No customer contact information is included. Retried checkout submissions refer to the same order and do not create duplicate notification entries.

The feed loads on sign-in and refreshes every 3 seconds and immediately when the tab becomes visible. Requests cannot overlap, time out after 15 seconds, and retry after network failures without clearing the last successful list. Logout cancels polling and clears account-specific UI. Clicking an entry opens the orders list; mark-all-read is available.

Read markers are stored per user in this browser (maximum 200 IDs), not synchronized across devices. The feed is a recent-order inbox, not an unlimited notification archive. No database migration is required. This feature does not request browser notification permission or use push notifications. Existing mobile delivery/customer messaging is unchanged.

Deploy/restart the backend and deploy the portal together. Staff must have orders.view access; administrators use their existing administrator permission bypass.
New arrivals show an in-app toast once (initial history is silent). The development proxy uses port 5099, matching the customer application and the backend HTTP launch profile. Restart ng serve after changing proxy configuration.

New arrivals also play the supplied shopify_charm_sound.mp3 recording, bundled as assets/audio/order-arrival.mp3. Browser audio is unlocked by sign-in or another user gesture. The bell menu includes Enable sound (with preview) and Mute; this browser remembers the preference. Initial history and duplicate polls remain silent; unavailable audio does not interrupt visual notifications.

The Orders list now uses GET /api/PortalOrders (server paging/search/status and live totals) and GET /api/PortalOrders/{id} (customer/delivery/order lines). Both require orders.view and refresh every 3 seconds. Notification links open the matching order details. Accept uses the existing authorized Order/confirmOrder endpoint. Seed order/return/feedback/cart/status arrays are empty, and the legacy browser order store is no longer restored. Return and feedback pages show no fabricated records; those workflows are not backed by this order feed.

The original order-console route and layout are retained. Authenticated OrderEvents streams trigger notification/table/detail refresh immediately after order commit; periodic three-second polling is removed. Reconnect refreshes missed state. Product thumbnails in order details, editing and catalog results use the backend-resolved product image. Deploy the new API with the portal; event fan-out is in-process and requires a shared event bus before scaling to multiple API processes.
