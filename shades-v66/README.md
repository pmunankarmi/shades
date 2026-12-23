# Shades V7.0 WordPress theme

Converted from the supplied Shades Beach Website V7.0 ZIP. English and Arabic page templates retain the original CSS, images, animation, responsive layouts and booking journey.

## Dependencies and installation

Use WordPress with PHP 8.2+, your licensed ACF Pro, Polylang, and Shades Booking Connector 1.6.1 or later. Plugins and ACF licenses are not bundled in this theme.

1. Install and activate the dependencies, then upload and activate `shades-v66.zip`.
2. Back up the destination database. On a new or designated conversion site, run these separately:
   ```sh
   wp shades setup
   wp shades import
   ```
   Setup configures English/Arabic directories with shared slugs. Import creates and links the original pages, uploads editable images, creates navigation, sets the English homepage and permalinks, and initially discourages search indexing. It preserves previously imported page field edits. Existing unrelated slugs must be resolved before import on an established site.
3. Edit pages through their ACF fields in the classic editor. Use Polylang's normal linked English/Arabic pages. Edit shared content and logos in **Shades Theme Options**, and menus in **Appearance → Menus**. Site Logo and the primary ACF logo synchronize both ways.
4. In **Booking Connector**, select the intended service destination. Only after verifying that destination, enable the theme booking connector in **Shades Theme Options**. New imports default to disabled. The local conversion preview was explicitly configured for staging at `https://service.shades.orionstaging.dev/api/`.
5. Review the imported editorial rates, hours, policies, contact details and membership information before publishing; these are content from the ZIP. Search indexing should only be enabled when ready to launch.

## Booking integration

The ZIP's visit flow, homepage quick booking and stay flow use `assets/js/wordpress-bridge.js` to call the existing WordPress connector. Availability, checkout totals and create requests go through same-origin WordPress REST endpoints; the browser does not call the service directly. No credentials or staff report sessions are embedded in the theme.

Supported service accommodations: `glamp-1`, `chalet-1`, `villa-1`. Availability is checked for the chosen guests, type and duration; unknown/unavailable calendar dates cannot be selected. Quotes are fetched again before submitting. A changed total requires another review, and uncertain create responses block another request in that browser session. Booking creation requires the ZIP's agreement checkbox and the connector's server validation. No payment is collected by this theme.

Hotel rooms retain the source's request-only presentation; they are not supported by the booking connector. Connector 1.9.0 adds a staging-only membership integration: customer login/registration, authoritative membership prices and multipart application transport. The separate staging service patch must be installed first. Missing/unconfigured prices block the form; package 11 remains unsupported. Membership transport refuses live/custom destinations, does not use staff sessions and never returns a demo success. No account or application is automatically sent when a page opens. Original promotional/period labels remain editorial configuration; quotes and availability are authoritative service responses. No client-side promo discounts are applied by the bridge.

A missing upstream price endpoint or unavailable service is displayed as a failed/unavailable check, never replaced by demo rates. Staging must provide usable availability and quote responses before a real end-to-end booking can be verified. No real booking was submitted during this conversion. Do not treat mock tests as proof that staging accepted a booking.

## Verification

`node wordpress-theme/tests/bridge-test.cjs` from the project root exercises the bridge with a mock connector: typed guest payloads, multi-night checkout dates/quote display, changed prices, disabled integration and uncertain-submission protection. All theme PHP and JavaScript files were syntax checked. Local English/Arabic visit pages and staging calendar responses were checked in the browser.

The theme includes a real 1200 × 900 WordPress theme screenshot. Source assets remain owned/licensed as supplied by the project. The guarded Polylang slug integration reuses the project's prior implementation with its original attribution.

## GitHub theme updates

The theme uses [pmunankarmi/shades](https://github.com/pmunankarmi/shades) and the standard WordPress theme update screens. There is no extra updater page or button. Each successful push to the repository's `main` branch publishes a versioned `shades-v66.zip`; use that release asset when installing. Administrator visits refresh this theme's update entry at most once per 15 minutes, alongside normal WordPress update checks. The updater never changes the booking destination or reruns the content import. Install the updater-enabled theme once on older sites to enable future native updates.

## V7.0 design update (theme 1.1.0)

Includes the expanded English/Arabic hotel page, brand sun-pattern image reveals and removal of the expired Jazz Night event. Existing fields retain their names and saved edits. New hotel content uses new fields and template defaults; no re-import is needed. The installed theme folder remains `shades-v66` for update continuity. Booking service settings and connector behavior are preserved.

### Confirmation correction (1.1.1)

WordPress service confirmations now say that the request was sent and is awaiting review, with no charge collected. They no longer fall through to the original prototype message. This applies to English and Arabic visit/stay confirmations after a successful service response. Other transport modes retain their original messages.

## Structured content (1.2.0)

Stays and Experiences have separate classic-editor admin sections. Stays use the Stay Types taxonomy with linked English/Arabic Hotel, Chalets and Glamping terms. The existing hotel/chalet overview pages remain Pages; glamping remains its accommodation detail at its original address.

After updating an existing site, open Appearance → Shades Theme Setup and run **Organize Stays and Experiences** once. This changes the six existing accommodation entries per language to Stays while preserving IDs, content fields, parent metadata, URLs, translation links and native menu references. Nine Experience sections per language are copied into translated Experience entries; existing overview anchor URLs are retained. Repeating the action does not create duplicate entries or overwrite their edits. Original Experience fields remain in the database as a fallback/backup. WP-CLI equivalent: `wp shades organize`.

Edit a Stay's title, featured image and layout fields in Stays. Choose an existing accommodation layout/booking type to connect its booking link; creating a WordPress Stay does not create inventory or prices in the booking service. Hotel/chalet/all-stays overview cards query published Stay entries in their matching language and taxonomy. The supplied templates continue to control accommodation detail layouts.

Edit Experience titles and featured images with native WordPress fields, descriptions in the classic editor, and headlines/button labels/links in ACF. New Experience entries use native content and an optional headline. The Experience overview and its anchor navigation query published entries by language and Order. Existing individual detail URLs are `/en/experience/{slug}/` and their linked Arabic equivalents. Homepage promotional copy remains separately editable in the homepage fields.

The existing Polylang slug integration is reused once. Neither the booking connector destination nor booking records are changed. Classic editor/widgets, logo synchronization, theme screenshot and native GitHub updates remain enabled. Test content organization locally with `wp eval-file tests/content-types-wordpress-test.php`; temporary edits are restored and no service request is made.

## Staging memberships (theme 1.3.0)

Requires connector 1.9.0 and the matching `cpanel/membership-staging` service patch. Install the service patch first, then replace the plugin/theme ZIPs without importing content. Both membership cards and comparison prices load from the service; the application plan picker waits for those prices, rechecks the selected rate on submission and requires renewed agreement if it changes. Guest identity fields and photos stay in memory rather than the join draft in browser storage. Service authentication cookies remain encrypted on the WordPress server for 20 minutes. Visit/stay service settings and native updaters are preserved. See the patch README for the exact deployment order, service contracts and validation limits.

## Original live membership preview

With connector 1.10.0, select Original live website and service for Membership service and retain read-only preview. Published prices load from the original live page, independently of visit/stay settings. The membership page identifies the published-price source and paused applications. Browser and server prevent account/application requests in preview mode. Live application submission stays paused pending review of deployed duration handling; the update does not modify either service or create any account/application.
