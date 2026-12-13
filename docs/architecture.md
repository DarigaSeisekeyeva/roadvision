# RoadVision system architecture

```mermaid
flowchart TD
  A["main.tsx · starts MSW and mounts router"] --> R["App · guards and route composition"]
  R --> C["Feature containers · hooks and dispatch"]
  C --> P["Presenters · props and accessible events"]
  C --> S["Redux Toolkit · canonical entities and request state"]
  S --> T["Thunk with injected RoadVisionApi"]
  T --> H["Shared fetch client · same-origin /api"]
  H --> M["MSW Worker · typed request handlers"]
  M --> L["Browser storage · seeded demo database"]
  S --> D["Analytics · derived selectors"]
  S --> I["Detection · history and details"]
  S --> N["Notifications · unread selector"]
  S --> B["Model Performance · per-device benchmarks"]
```

```mermaid
sequenceDiagram
  actor User
  participant Form as Detection presenter
  participant Container as Detection container
  participant Store as Redux Toolkit
  participant API as Injected API client
  participant Mock as MSW and browser storage
  User->>Form: Choose source and model, then Run detection
  Form->>Container: Submit
  Container->>Store: Dispatch runInspection with operation ID
  Store-->>Form: Render processing state
  Store->>API: POST /api/inspections
  API->>Mock: Same-origin HTTP request
  Mock->>Mock: Persist inspection and optional notification together
  Mock-->>API: Return committed entities
  API-->>Store: Fulfilled action
  Store-->>Container: Navigate to details
  Store-->>User: Canonical data updates History, Dashboard and unread count
```

App composition imports feature entry points. Feature logic imports shared contracts, hooks and UI. Detection exposes the canonical inspection slice and selectors to app composition. Analytics receives that dataset through its container props. Feature state never imports another feature. MSW imports shared contracts and keeps data fixtures behind HTTP handlers. Presenters receive data and callbacks as props.
