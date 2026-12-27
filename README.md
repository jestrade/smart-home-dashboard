# Smart Home Dashboard

One dashboard for Tuya / Smart Life devices, your Volvo, Tesla, BYD, Volkswagen or Hyundai, Google Nest, and anything else via Home Assistant.
React + Vite frontend, Firebase Auth + Firestore + Cloud Functions backend.

```
web/            React app (Home, Energy, Car, Charger, Solar, Integrations, Activity tabs)
functions/      Cloud Functions: provider integrations, sync, commands, OAuth, per-IP guard
bridge/         Runs at home for LAN-only devices (Motion Blinds)
home.example/   Sample household configuration (copy to home/, which git ignores)
firestore.rules
```

## Screenshots

Demo mode with the sample home (`npm --prefix web run demo:sample`).

| Home | Energy |
| --- | --- |
| ![Home tab: widgets and the 3D floor plan with devices](docs/screenshots/desktop-home.webp) | ![Energy tab: live power, the day's curve and where the energy goes](docs/screenshots/desktop-energy.webp) |
| **Integrations** | **Activity** |
| ![Integrations tab: every provider and its status](docs/screenshots/desktop-setup.webp) | ![Activity tab: commands and the security log](docs/screenshots/desktop-activity.webp) |

| Home | Energy | Setup | Activity |
| --- | --- | --- | --- |
| ![Home tab on a phone](docs/screenshots/mobile-home.webp) | ![Energy tab on a phone](docs/screenshots/mobile-energy.webp) | ![Integrations tab on a phone](docs/screenshots/mobile-setup.webp) | ![Activity tab on a phone](docs/screenshots/mobile-activity.webp) |

To retake them, run the sample demo and then `node web/scripts/screenshots.mjs` (uses your installed Google Chrome).

## How it works

```
Browser ──callable──▶ Cloud Functions ──▶ Tuya / Volvo / Tesla / BYD / Volkswagen / Hyundai / Google SDM / Home Assistant APIs
   ▲                       │
   └──── live snapshot ─── Firestore (devices, integrationStatus, events)
```

- **Credentials never reach the browser.** API keys and OAuth tokens live in `integrations/*`, which
  Firestore rules make server-only. You enter them once on the Integrations tab.
- Devices from every provider are normalized into `devices/{provider_id}` with a common `state` and
  `capabilities` list, so the UI doesn't care where a device came from.
- Commands (`sendCommand`) go through Functions, update the device doc and append to `events`.
- `scheduledSync` refreshes all providers once a day, at 00:05 in `HOME_TZ`; the ↻ button syncs on demand.
- Access is an email allowlist in `config/access`. The first person to sign in claims the dashboard;
  add other household members to the `emails` array in the Firestore console.

## Try it without any accounts

```bash
npm run setup
npm run demo
```
Open http://localhost:5173. Demo mode uses sample devices in memory.

## Set up for real

1. **Firebase project** (Blaze plan is required for Cloud Functions and outbound API calls).
   - Create a project, add a Web app, enable **Authentication → Google** and **Firestore**.
   - Copy `.firebaserc.example` to `.firebaserc` and put your project ID in it.
   - Copy `web/.env.example` to `web/.env.local` and fill in the web app config.
   - Copy `functions/.env.example` to `functions/.env` and set `HOME_TZ` to your time zone.
2. **Your home:** `cp -R home.example home`, then edit it (see [Your home](#your-home)).
3. **Deploy:** `firebase deploy` (builds the web app, deploys hosting, rules and functions).
4. Open the hosted URL, sign in with Google, and **Claim dashboard**.
5. On **Integrations**, set up each provider:

| Provider | What you need | Notes |
| --- | --- | --- |
| Tuya / Smart Life | Cloud project at iot.tuya.com with your app account linked; Access ID + Secret | Pick the endpoint for your data center. Syncs immediately on save. |
| Volvo | App at developer.volvocars.com: client ID, secret, VCC API key | Register the redirect URI shown in the card, then **Connect**. |
| Tesla | App at developer.tesla.com (Fleet API): client ID + secret | Host your public key, register as a partner in each region, add the redirect URI shown in the card, then **Connect**. Read-only; sleeping cars are not woken. |
| Hyundai | Pleos Vehicle Data API client ID + secret, and your VIN | Europe only (EU Data Act); needs Pleos approval. Syncs on save. |
| Volkswagen | Gateway URL + API key | Unofficial / best-effort: VW has no public owner API, so status comes from a gateway you run or subscribe to. |
| BYD | Gateway URL + API key | Unofficial / best-effort: BYD has no public owner API, so status comes from a gateway you run or subscribe to. |
| Google Nest | Google Cloud OAuth client + Device Access project (US$5 one-time) | Only Nest thermostats/cameras/doorbells are available via Google's cloud API. |
| Home Assistant | Public URL + long-lived token | The bridge for everything else (Zigbee, Z-Wave, Matter, Hue, Shelly…). |
| Motion Blinds | Motion key (from the app) + the home bridge in `bridge/` | The gateway API is LAN-only, so `bridge/motion-bridge.mjs` runs at home and relays state and commands. See `bridge/README.md`. |
| Huawei FusionSolar | Northbound API user (user name + system code) created by the company admin | Set the host for your region. Only one API session is allowed at a time, so a relogin can sign out another API tool. Read-only. |
| SolarEdge | Monitoring API key (Admin → Site Access) | Site ID is optional. Each sync makes one list call plus one call per site, to stay under the daily quota. Read-only. |
| Enphase Enlighten | App at developer-v4.enphase.com: API key, client ID, secret | Register the redirect URI shown in the card, then **Connect**. Polls at most every 60 min by default (free-plan quota). Read-only. |
| Growatt | OpenAPI token from the Growatt OSS / ShineServer account | Pick the endpoint for your region. Read-only. |

The OAuth redirect URI is `https://us-central1-<project-id>.cloudfunctions.net/oauthCallback`.

### Local development against emulators

```bash
npm run emulators            # auth, firestore, functions (needs Java)
# in web/.env.local: VITE_USE_EMULATORS=true
npm run dev
```

## Your home

Everything about your own household lives in `home/`, which git ignores, so your house plan and
photos never reach the repository. Without it the app uses the sample in `home.example/`.

| File | What it holds |
| --- | --- |
| `home/site.json` | The app's name and the contact email shown on the terms page. |
| `home/house.ts` | The one-floor plan behind the 3D view on the Home tab: rooms (with the room names that map to them), walls, doors, windows, furniture and the plot. Export `null` to hide the plan. |
| `home/home.config.ts` | Car profiles with photos, 3D car models, and the page background photos. |
| `home/car/*.glb` | Optional 3D model of each car on the plan (see below). |

To trace your house, open a floor plan image, read the corners in pixels and set `scale` to
metres per pixel. `npm --prefix web run export:glb -- ../home/house.glb` saves the result as a
glTF model you can open in Blender or any 3D viewer. Add car models after the output path to
include them: `npm --prefix web run export:glb -- ../home/house.glb ../home/car/model.glb`.

### Your car in 3D

The plan draws a simple generic car on each `car` item in `house.ts`. To show your own, download
a `.glb` of your car (Sketchfab and similar sites have many, often CC-BY; keep the credit next to
it), save it in `home/car/` and list it in `home/home.config.ts`:

```ts
import ev from './car/model.glb?url';

const config: HomeConfig = {
  // …
  carModels: [ev], // one per car in house.ts, in order; the last one is reused
};
```

The model is scaled to the car's spot on the plan and turned to its `head` direction, so only its
nose needs to point towards +z. Keep it small for phones: a few MB at most (for example
`npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt`).

Keep `home/` backed up somewhere private (a private repository or a synced folder).

## Adding another integration

Create `functions/src/providers/<name>.js` exporting `{ id, requiredConfig, configFields, listDevices(cfg, ctx), command(cfg, device, action, value, ctx) }`
(plus `oauth` if it uses OAuth), register it in `providers/index.js`, and add its form to `web/src/providers.ts`.
`listDevices` returns normalized devices: `{ providerId, name, type, online, state, capabilities, meta }`.

## Analytics (optional)

The dashboard can report usage to Google Analytics 4. It is off until you set a measurement ID:

1. In GA4 create a Web data stream (Admin → Data streams) and copy its ID (`G-…`).
2. Put it in `web/.env.local` as `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX` (the value shown is a placeholder and is ignored), then rebuild.

With no ID, no script is loaded and nothing is sent. If the script is blocked by an ad blocker, the app works as usual.

| Event | When | Parameters |
|---|---|---|
| `page_view` | First load and every tab change | `page_path` (`/home`, `/energy`, `/vehicle`, `/charger`, `/solar`, `/integrations`, `/activity`), `page_location`, `page_title` |
| `button_click` | Any button is pressed | `route` (the tab), `button_label` (its `data-track` value, `aria-label` or text, max 60 characters), `button_id` (its `data-track` value or `id`, if any) |

To report on the click parameters, register `route`, `button_label` and `button_id` as custom dimensions in GA4 (Admin → Custom definitions, event scope). To give a button a stable name, add `data-track="my-button"` to it.
Events contain no names, emails or device identifiers, and ad personalization and Google signals are disabled.
Because labels come from the button text, avoid putting personal data in the text of a button.

## Security notes

- Unlocking the car or a door asks for confirmation in the UI; every command is logged in **Activity** with who sent it.
- Credentials are stored in Firestore (server-only by rules, encrypted at rest). For stricter setups, move them to
  Secret Manager (`defineSecret`) — each provider reads them from one `loadConfig()` call in `functions/src/lib/service.js`.
