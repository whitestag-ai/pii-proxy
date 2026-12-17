import Fastify, { type FastifyInstance } from "fastify";
import type { PiiProxy } from "@whitestag/pii-proxy-core";
import { registerAuth } from "./auth.js";
import { registerHealthRoute } from "./routes/health.js";
import { registerAnonymizeRoute } from "./routes/anonymize.js";
import { registerDeanonymizeRoute } from "./routes/deanonymize.js";
import { registerSafeCallRoute } from "./routes/safe-call.js";
import { registerAnthropicPassthroughRoute } from "./routes/anthropic-passthrough.js";
import {
  registerOpenaiChatPassthroughRoute,
  GEMINI_OPENAI_COMPAT_UPSTREAM,
} from "./routes/openai-chat-passthrough.js";

export interface BuildServerOptions {
  sharedKey: string;
  classifierUrl: string;
  dpo: PiiProxy;
  fetchFn?: typeof fetch;
  logger?: boolean;
}

export async function buildServer(opts: BuildServerOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false });
  registerAuth(app, { sharedKey: opts.sharedKey });
  registerHealthRoute(app, { classifierUrl: opts.classifierUrl, fetchFn: opts.fetchFn });
  registerAnonymizeRoute(app, { dpo: opts.dpo });
  registerDeanonymizeRoute(app, { dpo: opts.dpo });
  registerSafeCallRoute(app, { dpo: opts.dpo, fetchFn: opts.fetchFn });
  registerAnthropicPassthroughRoute(app, { piiProxy: opts.dpo, fetchFn: opts.fetchFn });
  registerOpenaiChatPassthroughRoute(app, { piiProxy: opts.dpo, fetchFn: opts.fetchFn });
  registerOpenaiChatPassthroughRoute(app, {
    piiProxy: opts.dpo,
    fetchFn: opts.fetchFn,
    path: "/gemini/v1/chat/completions",
    upstreamUrl: GEMINI_OPENAI_COMPAT_UPSTREAM,
    agent: "gemini-chat-passthrough",
  });
  await app.ready();
  return app;
}
