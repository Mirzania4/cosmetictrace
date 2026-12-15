import { describe, expect, it } from "vitest";
import { jalankanAgent } from "./agent.mjs";

function createGroqStub(calls) {
  return {
    chat: {
      completions: {
        create: async (request) => {
          calls.push(request);
          return { choices: [{ message: { content: "Jawaban ringkas." } }] };
        },
      },
    },
  };
}

describe("AI Agent tools", () => {
  it("uses only the on-chain check tool and retains batch context for general answers", async () => {
    const calls = [];
    const result = await jalankanAgent(createGroqStub(calls), "test-model", "Apa komposisi batch ini?", {
      batchNumber: "CT-BATCH-02",
      batchIngredients: "Aloe Barbadensis Leaf Extract, Pachyrhizus Erosus Root Extract",
    });

    expect(result.jejak.map((item) => item.tool)).toEqual(["cek_bukti_onchain"]);
    expect(calls[0].tools.map((tool) => tool.function.name)).toEqual(["cek_bukti_onchain"]);
    expect(calls[0].messages[1].content).toContain("Aloe Barbadensis Leaf Extract");
  });
});
