import { task } from "@renderinc/sdk/workflows"
import { researchStock } from "./research-stock.js"

/**
 * Same research function, owned by a Workflow task.
 */
export const researchStockTask = task(
  {
    name: "researchStock",
    timeoutSeconds: 120,
  },
  async function researchStockTask(ticker: string) {
    return researchStock(ticker)
  },
)

console.log("Registered Workflow task: researchStock")
