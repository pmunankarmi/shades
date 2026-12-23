# Shades WordPress theme

The V7.0 Shades Beach design as an English/Arabic classic WordPress theme, with ACF Pro content and the existing Shades Booking Connector integration.

## Install

Download **shades-v66.zip from the latest GitHub release** and upload it through Appearance → Themes. The GitHub source-code ZIP contains development files and is not the WordPress installation package.

Install your licensed ACF Pro, Polylang, and the separate [Shades Booking Connector](https://github.com/pmunankarmi/shades-booking). Configure the connector destination first. Then use Appearance → Shades Theme Setup to configure languages and import pages/media. Existing imported field values are preserved. See [theme installation notes](shades-v66/README.md).

## Standard WordPress updates

Every successful push to `main` validates the code, assigns a new version and publishes an installable `shades-v66.zip` release. No manual tag or separate release button is required. Pull requests run validation only.

The theme's `Update URI` points to this repository. New versions appear in **Dashboard → Updates** and **Appearance → Themes**, using WordPress's ordinary update action. The updater adds no admin menu, custom notice or update-check button. It checks during normal WordPress update checks and at most once per 15 minutes on administrator visits. A GitHub push does not automatically install changes on a website; WordPress's own auto-update setting remains under the site owner's control.

An older installation that does not contain the updater needs the new release installed once. Later releases are detected normally. Updates replace theme files; keep content changes in ACF/WordPress and custom code in a child theme. Updates do not rerun the page import or change the booking service URL.

Only the expected published release asset is accepted. Downloaded ZIPs are checked against GitHub's asset digest. Drafts, prereleases and incomplete releases are ignored. A missing release or GitHub outage leaves the installed theme working.

## Stay booking flow

The booking launcher and stay form retain the supplied design. Chalets, villas and glamping use the configured service for availability, dates, prices and booking requests. No demo rates or simulated confirmation are used in WordPress.

Hotel requests follow the same six stages: room, dates, review, guest details, terms and receipt. With Booking Connector 1.11.0 or newer, Send hotel request saves names, dates and primary contact in WordPress only. Guests receive a local H- reference with Pending confirmation status after a successful save. Staff can review requests in Shades Booking → Hotel Requests. No WhatsApp handoff, service booking, hotel quote, payment or automatic confirmation email is created. Hotel room availability and price require staff confirmation. Guest identity/passport numbers are not collected. English and Arabic are supported. Update the connector before updating the theme; old connectors show an update-required message rather than falling back to WhatsApp or the live booking API.

## Release workflow

The source `Version` header is the minimum release version. Actions builds use the larger of that value and the previous published version plus one patch increment. To start a new minor/major version, change the header before pushing. Automated patch versions are stamped into the release ZIP without committing bot version bumps back to `main`.

Theme assets retain the licenses/ownership supplied with the project. Paid dependencies, credentials, database exports and customer data are not included.

## Validation

```sh
php tests/theme-updater-test.php
node tests/bridge-test.cjs
python3 scripts/build-release.py
```

Tests use local fixtures and make no booking or live-service requests. Staging currently provides evening visit quotes; zero-price Day Access and unsupported periods are blocked. Stay pricing still requires the service owner's missing staging price endpoint. Accounts and membership submissions need their own supported integration.
