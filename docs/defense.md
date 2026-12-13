# Defense walkthrough · 6 minutes 40 seconds

Before presenting, run the app locally and open `/?reset=1` in your demo browser. Open this document and the architecture diagram in separate tabs. Sign in with the demo account during the presentation.

| Time | Screen and actions | What to explain |
| --- | --- | --- |
| 0:00–0:40 | Sign-in screen, then Dashboard. | The research question concerns CNN efficiency on constrained devices. RoadVision demonstrates the future inspection and benchmark workflow with labeled mock data. |
| 0:40–1:35 | Open the architecture diagram. Point to app composition, features, shared API and MSW. | Containers handle orchestration. Presenters receive props and forward UI events. Redux is shared state for persisted entities. Form drafts, device selection and file previews are local. |
| 1:35–2:55 | Open New detection. Choose **Pothole segment**, select a model, and run it. Point to Processing, then inspect the bounding boxes, per-object confidence, and simulated latency. Toggle the boxes. | The form dispatches a thunk. The HTTP payload carries fixture metadata and a stable operation ID. The overlay uses normalized coordinates against the intrinsic image rectangle. |
| 2:55–3:50 | Open History, search for `road_segment_01.jpg`, then visit Dashboard and check that the count rose from 24 to 25. Apply a model and defect filter. Open Notifications and mark the new completion as read. | One normalized inspection feeds History and Dashboard. A fulfilled action triggers an app-level notification listener. The defect filter narrows the inspection cohort and the contributing objects. |
| 3:50–4:55 | Open Model performance. Point to the device, input size, fixture dataset, and model versions. Compare mAP and inference. Quickly switch Edge Device → Desktop CPU. | Lower inference time is an improvement, while the example optimized model loses mAP. Explain percent vs. percentage points and the per-device request ID guard. |
| 4:55–5:45 | Open `/detection/new?mock=detection-error` using the address bar. Select **Clear pavement**, run once, then retry. | Loading, recoverable failure, and successful zero-defect results are different states. The same selected inputs survive the failed request. |
| 5:45–6:40 | Open Settings and show the default controls, then return to the architecture diagram. | Feature-based ownership keeps changes local. A layer-based layout would suit a small single-workflow app. Explain fixture persistence, same-origin image privacy, and where to plug in a real API. |

## Questions to practice

- Where is a completed inspection stored, and what prevents separate analytics and history copies from diverging?
- Why is the request duration different from the mock inference metric?
- How do local File objects, reusable form state, Redux entities and browser storage differ?
- What would change when streaming progress from a real inference service?
