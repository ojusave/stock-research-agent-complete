#!/usr/bin/env node
/**
 * Smoke-test: POST research, expect taskRunId quickly, poll until memo.
 *
 * Usage:
 *   node scripts/verify.mjs --base-url https://your-service.onrender.com --ticker NVDA
 */

function arg(name, fallback = "") {
  const idx = process.argv.indexOf(name)
  if (idx === -1) return fallback
  return process.argv[idx + 1] ?? fallback
}

const baseUrl = arg("--base-url", process.env.BASE_URL || "http://127.0.0.1:3000").replace(
  /\/$/,
  "",
)
const ticker = arg("--ticker", "NVDA")
const timeoutMs = Number(arg("--timeout-ms", "120000"))

async function main() {
  const startedAt = Date.now()
  const startRes = await fetch(`${baseUrl}/api/research`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ticker }),
  })
  const startBody = await startRes.json()
  const elapsedStart = Date.now() - startedAt

  if (!startRes.ok) {
    throw new Error(`start failed: ${JSON.stringify(startBody)}`)
  }
  if (!startBody.taskRunId) {
    throw new Error(`expected taskRunId, got: ${JSON.stringify(startBody)}`)
  }
  if (elapsedStart > 5000) {
    throw new Error(`start was too slow (${elapsedStart}ms). Expected a quick receipt.`)
  }

  console.log(`started in ${elapsedStart}ms: ${startBody.taskRunId}`)

  while (Date.now() - startedAt < timeoutMs) {
    const res = await fetch(`${baseUrl}/api/research/${startBody.taskRunId}`)
    const body = await res.json()
    if (body.status === "completed") {
      if (!body.memo?.company) {
        throw new Error(`completed without memo: ${JSON.stringify(body)}`)
      }
      console.log("completed memo for", body.memo.company)
      return
    }
    if (body.status === "failed" || body.status === "canceled") {
      throw new Error(`run ${body.status}: ${body.error ?? ""}`)
    }
    await new Promise((r) => setTimeout(r, 2000))
  }

  throw new Error("timed out waiting for completion")
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
