# RoadVision

RoadVision is an Advanced Frontend Assignment 1 SPA for inspecting simulated road-surface defects and comparing example convolutional neural network benchmarks. It supports a master’s research topic on optimizing CNN-based road-defect detection for resource-constrained devices. The prototype uses mock outputs and demonstrates the workflow from inspection to analytics and model comparison.

## Run locally

Requirements are Node.js 20.19 or later and npm. Node.js 22 LTS is recommended.

```bash
npm ci
npm run dev
```

Open the localhost address printed by Vite. Choose **Continue with demo account**, or enter the credentials below to sign in as **Alex Morgan**.

| Field | Value |
| --- | --- |
| Email | `researcher@roadvision.demo` |
| Password | `roadvision-demo` |

```bash
npm run lint
npm test
npm run build
npm run preview
```

To run the browser checks against the production build, install Playwright’s Chromium and run the suite. With local Google Chrome installed, you can skip the browser installation and use `ROADVISION_BROWSER_CHANNEL=chrome npm run test:e2e`.

```bash
npx playwright install chromium
npm run test:e2e
```

MSW requires a browser with Service Workers and browser storage enabled on localhost or HTTPS. For static deployment, serve the content of `dist/` at the root and serve `index.html` for client-side routes. Serve the worker and static assets as files.

## Main workflows

- **Dashboard.** Filter counts, average confidence, average simulated inference time, activity, defect mix, and recent inspections by time period, model, and defect type. A defect filter includes inspections containing that class and limits object counts and confidence to matching objects. Reset returns to the last 30 days, all models, and all defect types.
- **Detection.** Choose a JPG, JPEG or PNG (10 MB maximum) or select a file from **Reference images**. The prepared images include bounding boxes where applicable. **Clear pavement** produces a successful zero-defect result.
- **Detection history.** Search by filename, filter by model and defect type, sort by date, and re-open completed results. An uploaded file stays in the current tab’s temporary preview cache, which holds up to six originals until reload or sign-out.
- **Model performance.** Compare seven metrics for the same device and fixture conditions. Quality changes use percentage points. Resource and throughput changes use relative percentages. Each bar pair uses its own metric scale.
- **Profile.** View your name, photo, email, and role. Use **Edit profile** to change your display name or add, replace, or remove a photo. The demo stores your changes in the current browser.
- **Researcher workspace.** Read completion notifications or set the default detection model, device profile, and notification preference.

## Structure and architecture

React, TypeScript, Vite, React Router, Redux Toolkit, MSW, Recharts, Lucide and CSS. Shared dropdowns use Radix Select for keyboard and focus behavior. Geist is used for interface text and IBM Plex Mono for metrics. ESLint, Vitest and Playwright cover code and behavior.

| Directory | Scope |
| --- | --- |
| `src/app/` | Composition root, routes, guards, layout, listener wiring and Redux store |
| `src/features/auth/` | Demo sign-in, sign-out, researcher session and profile |
| `src/features/detection/` | Detection workflow, canonical inspection entities, history and results |
| `src/features/analytics/` | Filter semantics, memoized aggregates, trends and chart rendering |
| `src/features/model-performance/` | Model catalog, device profiles, benchmark lifecycle and comparison |
| `src/features/notifications/`, `src/features/settings/` | Completion inbox and durable user preferences |
| `src/shared/` | Typed REST contracts, API adapter, image-preview hook, and common UI including the shared dropdown |
| `src/mocks/` | MSW handlers, example fixtures, scenarios, and browser persistence |
| `docs/`, `tests/` | Architecture, report, defense, asset provenance and automated checks |

Feature containers select and dispatch, while presenters use props and event callbacks. The application composes features and injects the API implementation through the thunk extra argument. Feature code depends on shared contracts, and shared hook types refer to the store via type-only imports. Features have no direct dependency on another feature’s components.

Detection owns one normalized inspection collection. Analytics derives its data from that collection and displays the same rows as History. A fulfilled detection adds a notification through a listener registered at the app boundary. The mock API writes the inspection and its optional notification together in one storage operation and uses a stable operation ID to keep retries idempotent.

See the [architecture and request flow](docs/architecture.md), [defense walkthrough](docs/defense.md), and [image provenance](docs/images.md).

## Mock REST API

The frontend makes same-origin asynchronous requests to `/api`. MSW intercepts them in the browser. Error responses have a JSON `message`. The primary entity and request definitions live in [domain.ts](src/shared/domain.ts), and the replaceable transport is in [api.ts](src/shared/api.ts).

| Method and path | Request and response |
| --- | --- |
| GET `/session` | Current demo user or null |
| POST `/session` | Email and password → demo user |
| POST `/session/end` | Clear demo session → null |
| GET / PATCH `/profile` | Get the current profile or save a display name and optional avatar → updated user |
| GET `/models`, `/devices`, `/samples` | Model, device or demo-image catalog |
| GET `/inspections`, `/inspections/:id` | Canonical list or inspection details |
| POST `/inspections` | Operation ID, filename, optional fixture ID, model ID → inspection and optional notice |
| GET `/benchmarks/:deviceId` | Device context and per-model metrics |
| GET / PATCH `/settings` | Preferences read or write |
| GET `/notifications` | Completion inbox |
| PATCH `/notifications/read` | Notice ID or null for all → updated notices |

## Reproducible demo states

Append the query to a localhost route and load the page. The app consumes the query parameters and keeps the scenario for that tab. Retry a one-shot error without reloading.

| URL | Behavior |
| --- | --- |
| `/?mock=slow` | Persistent delay for visible Loading states |
| `/detection/new?mock=detection-error` | First detection fails, then Retry detection succeeds |
| `/?mock=history-error` | First history response fails, then Try again succeeds |
| `/models?mock=benchmark-error` | First benchmark request fails, then Try again succeeds |
| `/models?mock=no-benchmark` | Device returns no results |
| `/?mock=empty` | Clear stored inspections and notifications and demonstrate Empty states |
| `/?mock=normal` | Normal response behavior with the current stored data |
| `/?reset=1` | Restore seeded data, clear saved preferences, and sign out in this browser |

Select **Clear pavement** for a reproducible successful inspection with no objects. Mobile CPU, Edge Device and Desktop CPU use separate fixed mock datasets.

## MVP limitations

The image overlays, model timings, metrics, and research account are demonstration fixtures. Uploaded image content stays in the browser. The detection API receives metadata and returns synthetic objects without bounding boxes for arbitrary uploads. Session state, metadata, settings, and notices persist in browser storage for a single demo identity. Storage is local to its browser origin. The client route guard provides demonstration access control. Metrics cannot support scientific or road-safety conclusions.

## Assignment 2 performance dataset

Run `npm ci`, `npm run build`, and `npm run preview -- --port 43171 --strictPort`.
Open `http://localhost:43171/inspections?dataset=performance` and sign in with **Continue with demo account**. Detection history contains 5,000 deterministic inspections with filenames `road_survey_00001.jpg` through `road_survey_05000.jpg`. Filters and sorting act on the full collection. In the Dashboard, choose **All time** to include the fixed dates.

The dataset choice is per tab. Its browser database is separate from the standard workspace. Use `?dataset=standard` to return to the ordinary workspace, or `?dataset=performance&reset=1` in a benchmark tab to restore the original 5,000 records and sign out of that dataset.

See the [Assignment 2 profiling methodology, results, and evidence](docs/assignment-2.md).
