import { TOOL_SLUGS } from "$lib/features/converter/catalog";

export const SITE_ORIGIN = "https://kovert.pages.dev";
export const SOCIAL_IMAGE_PATH = "/images/kovert-og.webp?v=3";

const STATIC_ROUTES = [
  "/",
  "/formats",
  "/how-it-works",
  "/help",
  "/privacy",
  "/about",
] as const;

export const INDEXABLE_ROUTES: readonly string[] = [
  ...STATIC_ROUTES,
  ...TOOL_SLUGS.map((slug) => `/tool/${slug}`),
];

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_ORIGIN).toString();
}
