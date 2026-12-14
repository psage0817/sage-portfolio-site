/* ask about sage: the small server behind the chat window on sagepark.design.
   It keeps the API key secret, adds my notes (about-sage.md) and the rules (rules.md),
   and streams the answer back to the page as plain text. Deployed on Cloudflare Workers. */
import Anthropic from "@anthropic-ai/sdk";
import RULES from "./rules.md";
import NOTES from "./about-sage.md";

const SITES = ["https://sagepark.design", "https://www.sagepark.design", "https://psage0817.github.io"];
const MAX_TURNS = 12;      // only the most recent part of a conversation is sent
const MAX_QUESTION = 500;  // characters in one question
const MAX_ANSWER = 2000;   // characters in an earlier answer sent back as context
const SORRY = "sorry, i can’t help with that one. you can ask me about my work, or email me at sagespark19@gmail.com.";

function cors(origin) {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}

// keep only a clean, short conversation: user and assistant turns, alternating, ending on a question
function clean(list) {
  if (!Array.isArray(list)) return null;
  const turns = list.slice(-MAX_TURNS).filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string" && t.content.trim());
  while (turns.length && turns[0].role !== "user") turns.shift();
  const out = [];
  for (const t of turns) {
    const content = t.content.trim().slice(0, t.role === "user" ? MAX_QUESTION : MAX_ANSWER);
    if (out.length && out[out.length - 1].role === t.role) out[out.length - 1].content += "\n\n" + content;
    else out.push({ role: t.role, content });
  }
  return out.length && out[out.length - 1].role === "user" ? out : null;
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("origin") || "";
    const allowed = SITES.includes(origin) || (env.DEV_ORIGIN && origin === env.DEV_ORIGIN);
    if (!allowed) return new Response("not allowed", { status: 403 });
    const headers = cors(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return new Response("post only", { status: 405, headers });

    // a few questions a minute per visitor, so nobody can run up the bill
    if (env.LIMITER) {
      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      const { success } = await env.LIMITER.limit({ key: ip });
      if (!success) return new Response("slow down", { status: 429, headers });
    }

    let body;
    try { body = await request.json(); } catch { return new Response("bad request", { status: 400, headers }); }
    const messages = clean(body && body.messages);
    if (!messages) return new Response("bad request", { status: 400, headers });

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const enc = new TextEncoder();

    ctx.waitUntil((async () => {
      let wrote = false;
      try {
        const stream = client.beta.messages.stream({
          model: "claude-opus-5-5",
          max_tokens: 2048,
          output_config: { effort: "low" },
          // the rules and notes are the same for every visitor, so they're cached between questions
          system: [{ type: "text", text: RULES + "\n\n" + NOTES, cache_control: { type: "ephemeral" } }],
          messages,
          // if a question gets declined, another model can still answer it
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            wrote = true;
            await writer.write(enc.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal" || !wrote) await writer.write(enc.encode((wrote ? "\n\n" : "") + SORRY));
      } catch (err) {
        console.error(err);
        // the page shows its own message when the answer is empty
        if (wrote) await writer.write(enc.encode("\n\n(the rest of this answer got cut off. try asking again.)"));
      } finally {
        await writer.close();
      }
    })());

    return new Response(readable, { headers: { ...headers, "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  },
};
