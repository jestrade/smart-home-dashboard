# Review rules

Rules for reviewing changes in this repo. Conventions that apply to all code live in `CLAUDE.md`; this file covers only what a review checks and how loudly it reports. Each rule below came up in at least two agent-pool reviews of this repo.

## What counts as Important

- A spec criterion that is not met, or that is marked passed without evidence.
- A browser or demo criterion that was not run. Reading the code or the CSS does not count as passing it.
- A credential that can leave the server in cleartext, reach a host the owner did not configure, or end up in logs.
- A change that breaks a rule in `CLAUDE.md`, such as an unlock command without the UI confirmation.

Everything else is a Nit.

## Always check

### Evidence

- The report separates what was run (with the command and its result) from what was only read. Anything not run is listed under "Not verified".
- UI and demo criteria are checked with `npm run check:browser` from `web/`, run as the whole command. A sandbox error (`listen EPERM`, Chrome failing to start) means the check did not run: report it as not verified, not as a code defect, and do not approve on the strength of reading the code.
- When a test or the typecheck fails for environmental reasons, the report says whether it also fails on the base commit.

### Scope

- The diff touches only what the spec and design name. Edits to `functions/src/lib/*`, `firestore.rules`, `service.js` or `functions/src/index.js` need a reason in the report.
- Departures from the design are named in the report, with the reason, even when they are improvements.
- Commits or uncommitted files the change did not make (an earlier `CLAUDE.md` commit on the branch, someone's work in progress) are named and kept out of the merge.
- No whitespace or formatting churn on lines the change does not otherwise touch.

### Providers (`functions/src/providers/*`)

- Every endpoint, field name, scope or error code not checked against the vendor's real API carries an `// unverified:` comment, and the final report repeats it.
- A user-supplied `endpoint`, `tokenUrl` or gateway URL must use `https://` before any key or secret is sent to it.
- Values that go into a URL path (VINs, ids) are encoded with `encodeURIComponent`.
- API keys in query strings, where the vendor requires it, never reach a log line or an error message.
- A cached token that the vendor rejects (401/403) is cleared and retried once before reporting bad credentials.
- A degraded result (a failed call shown as "Unknown" or offline) is not cached for the full poll interval, and a change of credentials invalidates the cache.
- `command()` on a read-only provider throws `ProviderError(..., 400)`.

### Web app (`web/`)

- Third-party scripts (analytics, maps) are optional: every call is wrapped so a blocked or missing script cannot throw into a click handler.
- Nothing personal or from the URL query string (OAuth return parameters) is sent to analytics.
- New UI is checked at phone width (375 px) and in both light and dark themes.

## Keep it quiet

- Report at most five Nits per review, most useful first.
- Do not re-report a gap that already exists on `main` and that the change does not touch. Mention it once as out of scope.
- Do not flag something the developer already disclosed in their report, unless the disclosure is wrong.
- Leave naming and style preferences out unless they hide a bug.
