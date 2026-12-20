import { supabase } from "@/integrations/supabase/client";
import type { Highlight } from "@/types/highlight";

export async function fetchHighlights(): Promise<Highlight[]> {
  return (await fetchHighlightPool()).highlights;
}

export async function fetchHighlightPool(): Promise<{ highlights: Highlight[]; expanding: boolean; syncedAt: string }> {
  const { data, error } = await supabase.functions.invoke("readwise-fetch", {
    body: {},
  });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(typeof data.error === "string" ? data.error : JSON.stringify(data.error));
  return { highlights: data.highlights as Highlight[], expanding: data.expanding === true, syncedAt: data.syncedAt };
}

export async function fetchAvailableTags(): Promise<string[]> {
  const { data, error } = await supabase.functions.invoke("readwise-fetch", {
    body: { listTags: true },
  });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(typeof data.error === "string" ? data.error : JSON.stringify(data.error));
  return (data.tags as string[]) || [];
}
