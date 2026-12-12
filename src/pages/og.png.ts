import type { APIRoute } from "astro";
import { renderOgCard } from "@/utils/ogCard";
import config from "@/config";

// Preview image for the home page and other non-post pages
export const GET: APIRoute = () =>
  renderOgCard({ title: config.site.description || "Notes" });
