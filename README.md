# Stock research agent (complete)

Same mock research agent as the starter, but research runs as a **Render Workflow** task. The web service returns a `taskRunId` immediately and the browser recovers the memo by polling.

## Required env (web service)

- `RENDER_API_KEY`
- `WORKFLOW_SERVICE_SLUG`

## Run web locally

```bash
npm install
npm start
```

## Workflow entry

```bash
npm run workflow:start
```

## Verify

```bash
npm run verify -- --base-url https://YOUR-WEB-SERVICE.onrender.com --ticker NVDA
```
