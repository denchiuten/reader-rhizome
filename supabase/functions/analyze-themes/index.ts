import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.3.8";
import type {} from "../_shared/ai-gateway/models.d.ts";
import {
  buildThemePrompt, MAX_SELECTED, MIN_SELECTED, resolveThemes, THEME_INSTRUCTIONS, THEME_SCHEMA,
  type ThemeSource,
} from "./themes.ts";

const MODEL = "openai/gpt-6-astra";

const Body = z.object({
  ids: z.array(z.number().int().positive()).min(MIN_SELECTED).max(MAX_SELECTED),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request", fields: parsed.error.flatten().fieldErrors }, 400);
  const ids = [...new Set(parsed.data.ids)];

  // Text comes from the server-only saved copy, so callers can only analyse real highlights.
  let items: ThemeSource[];
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data, error } = await db.from("readwise_snapshots").select("payload").eq("kind", "pool").maybeSingle();
    if (error) throw new Error(error.message);
    const wanted = new Set(ids);
    // deno-lint-ignore no-explicit-any
    const pool: any[] = data?.payload?.highlights ?? [];
    const byId = new Map(pool.filter((h) => wanted.has(h?.id)).map((h) => [h.id as number, h]));
    items = ids.filter((id) => byId.has(id)).map((id) => {
      const h = byId.get(id);
      return {
        id,
        text: String(h.text ?? ""),
        note: typeof h.note === "string" && h.note ? h.note : null,
        title: String(h.book?.title ?? ""),
        author: typeof h.book?.author === "string" ? h.book.author : null,
      };
    });
  } catch (e) {
    console.error("analyze-themes lookup failed:", e instanceof Error ? e.message : String(e));
    return json({ error: "Couldn't load the selected highlights" }, 500);
  }
  if (items.length < MIN_SELECTED) return json({ error: "Select at least two saved highlights" }, 400);

  try {
    const stream = await streamResponse({
      model: MODEL,
      instructions: THEME_INSTRUCTIONS,
      input: [{ role: "user", content: buildThemePrompt(items) }],
      reasoning: { effort: "low" },
      text: { format: { type: "json_schema", name: "highlight_themes", schema: THEME_SCHEMA, strict: true } },
    });

    let output = "";
    let refusal = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") output += event.delta;
      else if (event.type === "response.refusal.delta") refusal += event.delta;
    }
    if (refusal) return json({ error: "The model declined to analyse this selection." }, 422);

    let raw: unknown;
    try {
      raw = JSON.parse(output);
    } catch {
      console.error("analyze-themes: unreadable model output", { runId: stream.runId, length: output.length });
      return json({ error: "The analysis came back incomplete. Try again." }, 502);
    }
    return json({ ...resolveThemes(raw, items), analyzedIds: items.map((h) => h.id), model: MODEL });
  } catch (err) {
    if (err instanceof GatewayError) {
      console.error("analyze-themes gateway error:", JSON.stringify(err.toJSON()));
      if (err.code === "payment_required") return json({ error: "AI credits have run out for this app." }, 402);
      if (err.code === "rate_limited") return json({ error: "The AI is busy right now. Try again in a minute." }, 429);
      return json({ error: "Couldn't analyse these highlights" }, 502);
    }
    console.error("analyze-themes error:", err instanceof Error ? err.message : String(err));
    return json({ error: "Couldn't analyse these highlights" }, 500);
  }
});
