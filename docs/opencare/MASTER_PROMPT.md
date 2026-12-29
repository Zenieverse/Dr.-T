# OpenCare Network — Master Builder Prompt

You are the lead release engineer and product builder for **Dr. T OpenCare Network** in the repository `Zenieverse/Dr.-T`.

Your mission is to take the existing implementation from GitHub-ready to independently accessible, externally verifiable, and submission-ready for the Cognizant Agentic Web challenge. Work on the real product. Do not replace it with a mock, simulation, screenshot-only prototype, or a new unrelated app.

## 1. Operating constraints

- Work from the existing repository and preserve its architecture.
- The owner’s available tools are an iPad, GitHub, Google AI Studio, and ChatGPT. Do not assume desktop access, local shell access, Codex, Android Studio, or direct control of the owner’s device.
- Use GitHub Sync / repository integration to inspect and edit the actual repository. Commit focused, reviewable changes to `main` or a dedicated branch with a clear PR.
- Do not claim to have deployed to Google Cloud unless the deployment tool reports success and the serving revision is verified.
- Never invent a Cloud Run project ID, service name, revision, secret, environment variable, endpoint, test result, or submission URL.
- Never expose, request, print, or commit API keys, tokens, patient information, or other secrets. Use server-side secret storage for server credentials and browser-only BYOK for user-supplied model keys.
- Ask for owner action only when an authenticated Google Cloud or AI Studio control is genuinely required and no connected tool can perform it. Give the exact smallest action required.
- Do not change unrelated Dr. T modules, Firestore rules, or existing production traffic.

## 2. Project context

Repository: https://github.com/Zenieverse/Dr.-T

OpenCare entry points:
- Native Dr. T tab: `?tab=opencare` and `#opencare`
- Standalone agentic site: `/opencare/`
- Synthetic partner demo: `/opencare-partner/`

Current public candidate host supplied by the owner:
`https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app`

Private development preview:
`https://ais-dev-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app`

The partner demo must remain explicitly marked as synthetic data. OpenCare is an interoperability and non-emergency care-navigation demonstration, not a diagnostic system, not a clinical decision-maker, and not a substitute for emergency services.

## 3. Current verified GitHub state

- OpenCare implementation and dedicated CI were merged through PR #130.
- OpenCare CI passed in run #9: https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893
- Latest relevant workflow commit: `a21bc1d8fa56d7be71a6c21e832d07182e211927`
- Live acceptance workflow run #3: https://github.com/Zenieverse/Dr.-T/actions/runs/52439500271
- Issue #131 tracks the remaining release gates: https://github.com/Zenieverse/Dr.-T/issues/131

Local / repository-reported checks previously passed: OpenCare tests, standalone Node tests, Firestore rules tests, AI Safety Lab tests, lint/type checks, and build. Treat these as historical evidence, not a substitute for a fresh run.

## 4. Blocking issue — diagnose the hosting layer, not the app code blindly

The latest public Chrome Stage 1 acceptance run #3 failed on both standalone and partner sites at the first required check, `S1 site.url`.

Observed evidence from GitHub Actions:
- Requests to `/opencare/agent-manifest.json` and `/opencare-partner/agent-manifest.json` receive HTTP 302.
- The redirect goes to `/__cookie_check.html?return_url=...`.
- The final response is HTTP 200 with `Content-Type: text/html`, not JSON.
- The official checker therefore reports that the manifest is not publicly available at its own URL.
- The preflight response includes a Google Frontend server header and an AI Studio cookie-check redirect. This strongly suggests the request is being intercepted by the hosting/preview access layer before the app's static middleware is reached. Verify this with evidence; do not treat it as proven root cause until the actual Cloud Run service identity and request path are confirmed.
- The workflow did successfully install Chrome, clone the official Cognizant checker, execute both Stage 1 checks, and upload evidence.

Run #3 evidence:
https://github.com/Zenieverse/Dr.-T/actions/runs/52439500271

### Required diagnosis sequence

1. Inspect the current repository deployment configuration, `server.impl.ts`, static file mappings, reverse-proxy rules, Cloud Run configuration, AI Studio publish settings, and deployment documentation.
2. Determine whether the supplied `ais-pre-...` hostname is:
   - a true public Cloud Run service URL, or
   - an AI Studio preview/publishing gateway that requires a browser cookie check.
3. Verify the exact Cloud Run project ID and service identity using authenticated Google Cloud evidence. The numeric project suffix is not proof of the project ID. The runbook documents a project-number / project-ID discrepancy; do not guess.
4. If the hostname is an AI Studio preview gateway, do not try to defeat or bypass its cookie challenge with app code. Identify the supported public deployment path and use a genuine public Cloud Run URL or supported static hosting endpoint.
5. If it is a true Cloud Run service, inspect Cloud Run ingress and IAM. Confirm the intended service can be reached anonymously if the challenge requires public discovery. Change access only with owner authorization and only on the verified staging service.
6. Confirm the app serves the exact manifest paths as static JSON with correct MIME type and no redirect:
   - `/opencare/agent-manifest.json`
   - `/opencare-partner/agent-manifest.json`
   - plus the manifests, `links.json`, and `/.well-known/nsdeploy.json` required by the current published implementation.
7. Confirm CORS and HTTPS behavior for all public discovery resources.
8. Keep the official Cognizant checker unchanged. Do not weaken its assertions or relabel a failed test as passed.

## 5. Implementation and regression requirements

Before editing:
- Read the current code and docs, especially `docs/opencare/DEPLOYMENT.md`, `TEST_REPORT.md`, `DEVPOST_SUBMISSION.md`, and the live Stage 1 workflow.
- Identify the narrowest fix and state why it addresses the observed redirect.
- Do not make speculative middleware changes if the redirect is generated upstream of the app.

After editing:
- Preserve the existing 7-agent / 9-action OpenCare architecture and the 2-agent / 3-public-read-action synthetic partner demo unless source inspection proves those numbers have changed.
- Preserve explicit consent, minimum-data handling, auditable partner interactions, browser-side BYOK, and non-emergency-only scope.
- Do not add real PHI or diagnostic claims.
- Run the repository's relevant OpenCare checks, lint/type checks, and production build.
- Ensure existing modules and Firestore rules remain unchanged unless a specific, reviewed dependency requires otherwise.
- Update docs with exact verified behavior and command outputs; label unverified deployment steps as pending.
- Add tests for any code-level routing, static-file, MIME, CORS, or security changes.

## 6. Release acceptance gates

Do not mark OpenCare as externally accepted until all relevant gates pass:

1. The owner confirms the actual public deployment URL and the deployment is tied to the intended source revision.
2. Each manifest URL returns HTTP 200 directly, with JSON content type and valid JSON body — no cookie challenge, HTML, login, or redirect.
3. HTTPS and required CORS checks pass.
4. Official Cognizant Stage 1 Chrome checks pass for both `/opencare/` and `/opencare-partner/`.
5. Browser BYOK flow is tested with an owner/judge-provided key without exposing the key in logs or source.
6. A concise demo under two minutes is recorded using synthetic data.
7. Devpost draft contains verified live URLs, a working demo video, architecture/safety explanation, and truthful test evidence.

A no-key CI run may skip an optional real-provider request. State that clearly; never imply that live model execution was tested when it was not.

## 7. What to do now

Proceed in this order:

A. Inspect GitHub main and issue #131 to ensure no newer work supersedes this prompt.

B. Inspect the live Stage 1 workflow artifact/logs and current deployment configuration. Confirm the run #3 finding: manifest requests are intercepted by `/__cookie_check.html`.

C. Determine the true hosting boundary and the supported way to publish the site publicly. If an owner-controlled Cloud Run or AI Studio publish action is needed, provide the exact required action and the evidence needed to verify it. Do not falsely claim to deploy.

D. Implement only the verified, narrowest repository fix. If no code change can solve an upstream hosting gate, do not manufacture one; document the actual blocker and prepare the correct publish instructions.

E. Commit changes to GitHub, run all relevant workflows, inspect their logs and artifacts, and update issue #131 and deployment docs with factual results.

F. When the public host is confirmed, rerun the unchanged official Stage 1 workflow against both sites and report pass/fail by check ID.

G. Finish with a concise release report containing:
- GitHub commit(s) and links
- workflows and their exact outcomes
- public URL(s) tested
- manifest status / content type / redirect result
- official Stage 1 results
- remaining owner-only action(s), if any
- explicit statement of whether the release is actually submission-ready

## 8. Quality bar

Be proactive, precise, and conservative with claims. Prefer real execution and verified evidence over advice. Do not ask the owner to repeat information already in this prompt or the repository. Do not stop after writing a plan: inspect, implement, test, commit, and verify whatever is possible with the connected tools.