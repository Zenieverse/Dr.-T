# Presage VitalGarden — System Architecture (`v2.0.0-r2`)

## 1. End-to-End Architecture

```
Browser (React 18 + Tailwind + Vite)
 ├── VitalGardenApp (views: home | session | mindfulness | achievements | history | consent | settings | help)
 ├── VitalGardenConsent (explicit camera consent gate vg-consent-2026-r2-v2, telemetry opt-out, AI opt-in OFF, retentionDays)
 ├── VitalGardenSession (30 FPS rAF capture, 24-frame bounded queue, 10-frame/150ms flush, visibility auto-pause, Pause/Resume/Stop)
 │     ├── navigator.mediaDevices.getUserMedia({ video: 640x480@30fps, audio: false }) [Visible mirrored <video> guide]
 │     └── Offscreen canvas 240x180 RGBA -> tightly packed RGB24 -> base64 -> POST /api/vitalgarden/session/frames
 ├── VitalGardenMindfulness (camera-free 1m/3m/5m guided breathing programs + 4-6 pacer)
 ├── VitalGardenScene (living SVG canopy responding to verified breathingRate / upperTrace, 4 zones, 4 weather layers)
 └── VitalGardenClientService / VitalGardenPrivacyService / VitalGardenSessionService
       │
       ▼ HTTPS / REST (isolated /api/vitalgarden/*, Firebase Bearer + X-VitalGarden-Session-Token, rate limits + byte bounds)
Express 5 Backend (server.impl.ts)
 ├── GET  /api/vitalgarden/status         -> VitalGardenServerService.getReadinessStatus()
 ├── POST /api/vitalgarden/session/start  -> VitalGardenServerService.startSession({ telemetryEnabled, consentGranted, ownerScope })
 ├── POST /api/vitalgarden/session/frames -> VitalGardenServerService.processFrameBatch(...) [1..12 frames, <=8MB, 600 req/60s]
 ├── POST /api/vitalgarden/session/frame  -> VitalGardenServerService.processFrame(...) [Compatibility single-frame route]
 ├── POST /api/vitalgarden/session/stop   -> VitalGardenServerService.stopSession(sessionId, auth)
 ├── POST /api/vitalgarden/consent/revoke -> VitalGardenServerService.revokeConsentForOwner(ownerScope)
 └── POST /api/vitalgarden/reflection     -> VitalGardenServerService.generateOptInReflection(...) [HTTP 403 if opted out]
       │
       ▼ Process-Global Lock (src/server/smartSpectraNativeLock.ts) + Pure-FFI C ABI (koffi)
@smartspectra/node-sdk v3.4.0
 ├── Runtime Resolver: hasVulkanIcdSupport() & resolveVitalGardenMetricsConfig()
 │     ├── Headless Linux without Vulkan ICD -> CPU Breathing Suite: [BREATHING_RATE, BREATHING_AMPLITUDE, CHEST_BREATHING]
 │     └── Vulkan ICD Linux / macOS / Windows (or SMARTSPECTRA_FORCE_VULKAN_METRICS=1) -> Full 6-metric suite
 ├── useCustomInput(FrameTransform.kNone) + sendFrame(rgbBuffer, w, h, w*3, PixelFormat.kRGB, timestampUs)
 ├── Events: processingStatus, validationStatus, frameSentThrough, metrics (Buffer -> decodeMetrics), error (redacted)
 └── Cleanup: stopAsync() + destroy() (poisoned native sessions torn down & cleared automatically)
       │
       ▼ Minimal Persistence (metadata only, zero video frames, configurable retentionDays)
Firebase Firestore (firestore.rules) / Guest localStorage fallback
 ├── /vitalgarden_sessions/{sessionId}  (owner-isolated, immutable userId / createdAt / sessionMode)
 └── /vitalgarden_consents/{userId}     (owner-isolated consent, retentionDays, & opt-in governance)
```

---

## 2. Vulkan Runtime Resolver & SmartSpectra Metric Selection

Disassembly and native probes of `@smartspectra/node-sdk-linux-x64` v3.4.0 revealed that `PhysiologyInferenceCalculator::LoadModelFromBuffer` invokes `VulkanInferenceHelper::LoadModelFromBuffer` *before* checking `PRESAGE_FORCE_CPU_INFERENCE`. When Linux lacks a Vulkan ICD (`/etc/vulkan/icd.d/*.json`, `/usr/share/vulkan/icd.d/*.json`, `/usr/local/share/vulkan/icd.d/*.json`, or `VK_ICD_FILENAMES`/`VK_DRIVER_FILES`), `vkCreateInstance` returns `VK_ERROR_INCOMPATIBLE_DRIVER`, causing `kProcessingFailed` (`code=8`) once frames pass validation for `expressions-inference` or `phasic-bp-inference`.

`resolveVitalGardenMetricsConfig()` in `src/server/vitalGardenServerService.ts` therefore:
- Requests `[BREATHING_RATE (2), BREATHING_AMPLITUDE (3), CHEST_BREATHING (0)]` (`['breathing.rate', 'breathing.amplitude', 'breathing.upperTrace']`) when `hasVulkanIcdSupport()` returns `false`, enabling stable CPU-mode respiratory sensing at 24–30 FPS without Vulkan crashes.
- Enables `[PULSE_RATE, HRV, BREATHING_RATE, BREATHING_AMPLITUDE, CHEST_BREATHING, EXPRESSIONS]` when a Vulkan runtime is positively detected or `SMARTSPECTRA_FORCE_VULKAN_METRICS=1` is set intentionally on a GPU-enabled host.

---

## 3. Granular 19-State Signal Model & 12-Stage Diagnostics

Defined in `src/types/vitalGarden.ts` and rendered in `VitalGardenLiveSignalsPanel`:
- Key live distinction: `LIVE_READY` (server + key configured, `authVerified: false`), `SIGNAL_ACQUIRING` (frames streaming, awaiting decoded packets), `LIVE_RUNNING` (fresh verified packets `< 6s` old, `ValidationCode == 0 | 10`, `authVerified: true`), `SIGNAL_QUALITY_INSUFFICIENT` (low confidence or positioning warning), and `ERROR` (SDK/capture/transport fault).
- **12 Stages:** `CAMERA_PERMISSION` -> `CAMERA_STREAM_ACTIVE` -> `FRAME_CAPTURE_ACTIVE` -> `FRAME_TRANSPORT_ACTIVE` -> `FRAME_RECEIVED_SERVER` -> `FRAME_VALIDATION` -> `SDK_INPUT_ACCEPTED` -> `SDK_PROCESSING` -> `SDK_AUTHENTICATED` -> `MEASUREMENT_DECODED` -> `MEASUREMENT_FRESH` -> `LIVE_RUNNING`.

---

## 4. Protobuf Metrics Mapping (`decodeMetricsToVitalGardenSignals`)

Verified against `@smartspectra/node-sdk/js/messages/generated.d.ts`:
- **`breathing.rate` (`IMeasurementWithConfidence[]`)**: Extracts `value`, `confidence`, `stable`, `timestamp`. Marked `live_verified` when `stable === true || confidence >= 45`, else `low_quality`.
- **`breathing.amplitude` & `breathing.upperTrace` (`IMeasurement[]`)**: Extracts `value`, `stable`, `timestamp` (`confidence: null` in SDK schema).
- **`cardio.pulseRate`, `cardio.hrv`, `face.expression`**: Parsed identically when requested on Vulkan-capable runtimes; remain explicitly `'unavailable'` (`—`) on CPU-only Linux hosts.
