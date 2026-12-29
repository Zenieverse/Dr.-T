# OpenCare — Final Devpost Capture Checklist

## Official challenge requirements

The [official Devpost challenge page](https://cognizant-agenticweb.devpost.com/) requires:
- A public, working open-agentic website URL.
- A project description.
- A video under two minutes showing the project running in a browser, with the entrant explaining it in their own voice (not AI-generated).
- The video uploaded to YouTube and set to **Public**, with its URL entered on Devpost.
- One or more website screenshots.
- No third-party trademarks or copyrighted material in the video unless the entrant has permission.

**Deadline:** January 11, 2027 at 16:00 UTC (8:00 a.m. Pacific Time).

## Video recording checklist

- [ ] Use the current [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) and [DEMO_SUBTITLES.srt](./DEMO_SUBTITLES.srt).
- [ ] Record the real website running in Safari on the iPad.
- [ ] Narrate in your own natural voice. Do not use AI-generated narration.
- [ ] Keep the final video below 2:00 (target 1:50).
- [ ] Show the public standalone site and partner discovery flow.
- [ ] Show the deterministic emergency boundary and PII refusal using synthetic examples only.
- [ ] Show the consent preview before approving the synthetic partner lookup; show revocation/audit evidence.
- [ ] End on the local-session impact dashboard.
- [ ] Do not show provider-branded settings screens, third-party logos/marks, email addresses, account identifiers, API keys, or other secrets.
- [ ] Do not add music or other copyrighted media without permission.
- [ ] Upload to YouTube with visibility set to **Public** (not Private or Unlisted).
- [ ] Open the public YouTube URL in a private browser session to verify it plays without signing in.

## Screenshot checklist

Capture at least one clear browser screenshot. Recommended set:
1. **Network overview / agent explorer:** show the public OpenCare experience and its agent network.
2. **Open Web Discovery:** show the partner manifest discovered live, with the synthetic-demo label visible.
3. **Safety and consent:** show the emergency/PII safety result or the consent preview/audit state, using synthetic examples only.

For each screenshot:
- [ ] Keep it legible at normal viewing size.
- [ ] Avoid personal data, emails, API keys, provider account information, and notifications.
- [ ] Prefer the actual browser page over a mockup or slide.
- [ ] Do not include third-party trademarks in the video footage.

## Final Devpost form

- [ ] Project URL: https://zenieverse.github.io/Dr.-T/opencare/
- [ ] Partner URL: https://zenieverse.github.io/Dr.-T/opencare-partner/
- [ ] Repository URL: https://github.com/Zenieverse/Dr.-T
- [ ] Paste the public YouTube URL.
- [ ] Upload one or more website screenshots.
- [ ] Confirm the text description is consistent with the actual demo and synthetic partner disclosure.
- [ ] Submit before the official deadline.

## What must not be represented as complete yet

The public GitHub Pages sites passed official Chrome Stage 1. That does not replace physical iPad acceptance, an optional real-provider BYOK round-trip, authenticated Cloud Run API/MCP revision verification, the required human-narrated public video, or the final Devpost submission.
