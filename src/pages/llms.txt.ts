import type { APIContext } from "astro";
import { getPosts } from "../lib/posts.ts";
import { getProjects } from "../lib/projects.ts";
import { person } from "../lib/person.ts";

export async function GET({ site }: APIContext) {
  const projects = await getProjects();
  const posts = await getPosts();
  const lines = [
    "# Joe Saia",
    "",
    `> ${person.description}`,
    "",
    "## Portfolio",
    "",
    `- [About Joe Saia](${person.url}): Work history, education, résumé and contact information.`,
    ...projects.map(
      ({ id, data }) =>
        `- [${data.name}](${new URL(`/projects/#${id}`, site)}): ${data.type}`,
    ),
    "",
    "## Writing",
    "",
    ...posts
      .filter(({ data }) => !data.draft)
      .map(
        ({ id, data }) =>
          `- [${data.title}](${new URL(`/writing/${id}/`, site)}): ${data.summary}`,
      ),
    "",
    "## Optional",
    "",
    `- [The pecia system](${new URL("/pecia/", site)}): Interactive explainer on medieval book copying.`,
    `- [Writing feed](${new URL("/rss.xml", site)})`,
    "",
  ];
  return new Response(lines.join("\n"));
}
