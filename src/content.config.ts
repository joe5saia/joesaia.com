import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";

const writing = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/writing" }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    summary: z.string().trim().min(1),
    tags: z.array(z.string()).optional(),
    featured: z.boolean().optional().default(false),
    draft: z.boolean().optional().default(false),
    canonical: z.string().optional(),
    visualization: z.enum(["survival-to-80", "quality-layers"]).optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      type: z.string(),
      stack: z.array(z.string()),
      repo: z.url().optional(),
      website: z.url().optional(),
      appStore: z.url().optional(),
      highlights: z.array(z.string()),
      /** Position on the projects page. Entries without it are not listed. */
      order: z.number().int().positive().optional(),
      /** Shown on the home page too. */
      featured: z.boolean().optional().default(false),
      /** A screenshot for the projects page, with its alt text. */
      image: image().optional(),
      imageAlt: z.string().optional(),
      // Case-study copy from the previous projects page. No page shows it now.
      portfolio: z
        .object({
          summary: z.string(),
          engineering: z.string(),
          layers: z.array(z.object({ name: z.string(), tools: z.string() })),
          evidence: z.object({ label: z.string(), url: z.url() }).optional(),
        })
        .optional(),
    }),
});

export const collections = { writing, projects };
