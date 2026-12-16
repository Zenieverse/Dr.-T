# Dr. T — CareBridge Atlassian Forge App

**Competition:** Codegeist 2026  
**Track:** Apps for Specialized Industries — Healthcare Care-Navigation & Follow-Up Continuity  
**Forge app identity:** Independent from `apps/hatbridge-forge/`. The manifest currently contains the explicit unregistered CareBridge placeholder; no App ID is claimed until recovered or issued by Atlassian.

## Modules in the manifest

- Jira issue panel and global page
- Jira Service Management portal request detail panel
- Confluence global page and content action
- Rovo agent `carebridge-navigator` with four read-oriented care-navigation actions

These are repository declarations, not proof of registration, deployment, installation, or live availability.

## Declared Atlassian scopes

- `read:jira-work`
- `write:jira-work`
- `read:servicedesk-request`
- `write:servicedesk-request`
- `read:page:confluence`
- `read:confluence-content.summary`
- `read:confluence-space.summary`
- `storage:app`

## Local build and structural validation

Run from this directory with Node.js 22:

```bash
npm ci
npm run build:ui
npm run typecheck
npm run validate:manifest
```

The strict manifest validator intentionally fails while the CareBridge App ID placeholder remains. CI's `--allow-unregistered` mode is structural validation only and is not a deployment gate.

## Guarded registration and development deployment

1. Authenticate to the intended Atlassian account using `forge login`, then verify it with `forge whoami`.
2. Inspect the Atlassian Developer Console for an existing CareBridge app. If one exists, recover and use its existing App ID. Compare it with HatBridge's App ID; never reuse HatBridge's identity.
3. Only if no CareBridge app exists and this manifest still has the placeholder, run `forge register` exactly once from this app directory. Repeated registration can create a new app identity and disconnect previous environments, variables, secrets, and storage.
4. Verify the manifest now contains the correct real CareBridge Forge ARI, then run:

```bash
npm ci
npm run build:ui
npm run typecheck
npm run validate:manifest
forge lint
forge deploy -e development
forge install --product jira -e development --site zenieverse.atlassian.net
forge install --product confluence -e development --site zenieverse.atlassian.net
```

Do not deploy if any validation or lint step fails. Installation may require administrator approval. Confirm the intended site and development environment before accepting scopes.

## Release status

As of 2026-12-16, the repository CI and release documentation are merged, but the Forge app remains **unregistered, undeployed, and uninstalled**. Authenticated Forge lifecycle steps, live Custom Entity Store TTL/`FAIL_IF_EXISTS` checks, Rovo acceptance, synthetic JSM write/read-back, judge screenshots, public demo, and Devpost submission remain outstanding.

See [the detailed setup guide](../../docs/CAREBRIDGE_FORGE_SETUP.md) and [release checklist](../../docs/CAREBRIDGE_RELEASE_CHECKLIST.md). Never use real patient data in tests or demos.
