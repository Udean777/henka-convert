import { error } from "@sveltejs/kit";
import { getToolBySlug, TOOL_SLUGS } from "$lib/features/converter/catalog";
import type { EntryGenerator, PageLoad } from "./$types";

export const prerender = true;

export const entries: EntryGenerator = () =>
  TOOL_SLUGS.map((slug) => ({ slug }));

export const load: PageLoad = ({ params }) => {
  const tool = getToolBySlug(params.slug);
  if (!tool) {
    error(404, "Tool not found");
  }
  return { tool };
};
