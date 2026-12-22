import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ThemeAnalysis } from "@/lib/themes";

async function analyzeThemes(ids: number[]): Promise<ThemeAnalysis> {
  const { data, error } = await supabase.functions.invoke("analyze-themes", { body: { ids } });
  if (error) {
    // The function answers failures with a readable message in its body.
    const context = (error as { context?: unknown }).context;
    const body = context instanceof Response ? await context.json().catch(() => null) : null;
    throw new Error(typeof body?.error === "string" ? body.error : "Couldn't analyse these highlights");
  }
  return data as ThemeAnalysis;
}

export function useThemeAnalysis() {
  return useMutation({ mutationFn: analyzeThemes });
}
