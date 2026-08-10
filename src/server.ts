import express from "express"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { Render } from "@renderinc/sdk"

const app = express()
const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const render = new Render()

app.use(express.json())
app.use(express.static(join(root, "public")))

app.get("/healthz", (_req, res) => {
  res.status(200).json({ ok: true })
})

function workflowSlug(): string {
  const slug = process.env.WORKFLOW_SERVICE_SLUG?.trim()
  if (!slug) {
    throw new Error("WORKFLOW_SERVICE_SLUG is required")
  }
  return slug
}

/**
 * Starts research as a Workflow task and returns the task-run ID immediately.
 */
app.post("/api/research", async (req, res) => {
  const ticker = String(req.body?.ticker ?? "").trim()
  if (!ticker) {
    res.status(400).json({ error: "ticker is required" })
    return
  }

  try {
    const started = await render.workflows.startTask(
      `${workflowSlug()}/researchStock`,
      [ticker],
    )
    res.status(202).json({
      taskRunId: started.taskRunId,
      statusUrl: `/api/research/${started.taskRunId}`,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to start research"
    res.status(500).json({ error: message })
  }
})

/**
 * Returns Workflow task-run status and memo when complete.
 */
app.get("/api/research/:taskRunId", async (req, res) => {
  try {
    const details = await render.workflows.getTaskRun(req.params.taskRunId)

    if (details.status === "completed") {
      res.json({
        status: details.status,
        startedAt: details.startedAt ?? null,
        memo: details.results?.[0] ?? null,
      })
      return
    }

    if (details.status === "failed" || details.status === "canceled") {
      res.status(500).json({
        status: details.status,
        startedAt: details.startedAt ?? null,
        error: details.error ?? "Research failed",
      })
      return
    }

    res.json({
      status: details.status,
      startedAt: details.startedAt ?? null,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load research"
    res.status(500).json({ error: message })
  }
})

const port = Number(process.env.PORT ?? "3000")
app.listen(port, "0.0.0.0", () => {
  console.log(`stock-research complete listening on ${port}`)
})
