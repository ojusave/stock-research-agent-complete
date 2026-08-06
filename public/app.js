const KEY = "stockResearchTaskRunId"
const form = document.getElementById("research-form")
const tickerInput = document.getElementById("ticker")
const submit = document.getElementById("submit")
const statusEl = document.getElementById("status")
const memoEl = document.getElementById("memo")

function setStatus(text) {
  statusEl.hidden = !text
  statusEl.textContent = text
}

function renderMemo(memo) {
  memoEl.hidden = false
  memoEl.textContent = [
    `Company: ${memo.company} (${memo.ticker})`,
    "",
    "Current signals:",
    ...memo.currentSignals.map((s) => `- ${s}`),
    "",
    "Potential catalysts:",
    ...memo.potentialCatalysts.map((s) => `- ${s}`),
    "",
    "Key risks:",
    ...memo.keyRisks.map((s) => `- ${s}`),
    "",
    "Research summary:",
    memo.researchSummary,
  ].join("\n")
}

async function pollUntilDone(taskRunId) {
  setStatus(`Tracking run ${taskRunId}…`)
  while (true) {
    const res = await fetch(`/api/research/${taskRunId}`)
    const data = await res.json()
    if (!res.ok && data.status !== "failed" && data.status !== "canceled") {
      throw new Error(data.error || "Status check failed")
    }
    if (data.status === "completed") {
      setStatus(`Completed (${taskRunId})`)
      renderMemo(data.memo)
      return
    }
    if (data.status === "failed" || data.status === "canceled") {
      throw new Error(data.error || `Research ${data.status}`)
    }
    setStatus(`Status: ${data.status} (${taskRunId})`)
    await new Promise((r) => setTimeout(r, 2000))
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault()
  memoEl.hidden = true
  submit.disabled = true
  setStatus("Starting Workflow task…")

  try {
    const res = await fetch("/api/research", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ticker: tickerInput.value }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || "Request failed")
    localStorage.setItem(KEY, data.taskRunId)
    await pollUntilDone(data.taskRunId)
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Request failed")
  } finally {
    submit.disabled = false
  }
})

const existing = localStorage.getItem(KEY)
if (existing) {
  pollUntilDone(existing).catch((err) => {
    setStatus(err instanceof Error ? err.message : "Resume failed")
  })
}
