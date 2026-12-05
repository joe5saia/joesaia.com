import type { Html } from "@effect/ui/html";
import type { CollectionEntry } from "astro:content";
import { formatDate } from "../lib/posts.ts";

export function PostList(
  h: Html.H<never>,
  { posts }: { posts: CollectionEntry<"writing">[] },
) {
  return h.ul
    .class("posts")
    .children(
      posts.map(({ id, data }) =>
        h.li.children(
          h.time
            .attr("datetime", data.date.toISOString())
            .children(formatDate(data.date)),
          h.a.attr("href", `/writing/${id}/`).children(data.title),
        ),
      ),
    );
}
