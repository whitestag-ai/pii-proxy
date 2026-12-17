import { describe, it, expect, afterEach, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../../src/server.js";
import { GEMINI_OPENAI_COMPAT_UPSTREAM } from "../../src/routes/openai-chat-passthrough.js";
import type { PiiProxy } from "@whitestag/pii-proxy-core";

function mkPiiProxy(): PiiProxy {
  return {
    anonymize: vi.fn().mockImplementation(async (req: { text: string; agent: string }) => ({
      mappingId: "m-1",
      anonymizedText: req.text.replace(/Max Mustermann/g, "[PERSON_A]"),
      findings: [],
      warnings: [],
    })),
    deanonymize: vi.fn().mockImplementation((req: { text: string }) => ({
      text: req.text.replace(/\[PERSON_A\]/g, "Max Mustermann"),
    })),
    getMappingTable: vi.fn().mockReturnValue(new Map([["[PERSON_A]", "Max Mustermann"]])),
    close: vi.fn(),
  } as unknown as PiiProxy;
}

describe("POST /gemini/v1/chat/completions", () => {
  let app: FastifyInstance;
  afterEach(async () => app && (await app.close()));

  it("schwärzt, schickt an Geminis OpenAI-Endpunkt und stellt die Antwort wieder her", async () => {
    const piiProxy = mkPiiProxy();
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ index: 0, message: { role: "assistant", content: "Hallo [PERSON_A]." } }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    app = await buildServer({ sharedKey: "k".repeat(32), classifierUrl: "http://x", dpo: piiProxy, fetchFn });

    const res = await app.inject({
      method: "POST",
      url: "/gemini/v1/chat/completions",
      headers: { authorization: "Bearer gemini-key", "content-type": "application/json" },
      payload: { model: "gemini-2.5-flash", messages: [{ role: "user", content: "Grüße an Max Mustermann." }] },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().choices[0].message.content).toBe("Hallo Max Mustermann.");
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(GEMINI_OPENAI_COMPAT_UPSTREAM);
    expect(JSON.parse(init.body).messages[0].content).toBe("Grüße an [PERSON_A].");
    expect(init.headers.authorization).toBe("Bearer gemini-key");
    expect((piiProxy.anonymize as ReturnType<typeof vi.fn>).mock.calls[0][0].agent).toBe("gemini-chat-passthrough");
  });

  it("OpenAI-Route zeigt weiter auf OpenAI", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ choices: [] }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    app = await buildServer({ sharedKey: "k".repeat(32), classifierUrl: "http://x", dpo: mkPiiProxy(), fetchFn });
    await app.inject({
      method: "POST",
      url: "/openai/v1/chat/completions",
      headers: { authorization: "Bearer sk", "content-type": "application/json" },
      payload: { model: "gpt-4o", messages: [{ role: "user", content: "x" }] },
    });
    expect(fetchFn.mock.calls[0][0]).toBe("https://api.openai.com/v1/chat/completions");
  });
});
