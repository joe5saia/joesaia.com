import type { View } from "@effect/ui";
import { Html, HtmlServer } from "@effect/ui/html";
import { Cause, Effect, Schema } from "effect";

/** Astro supplies content and routes; Effect UI renders their static views. */
export async function renderView(
  name: string,
  view: (h: Html.H<never>) => View.Content<never>,
) {
  const component = Html.component({
    name,
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: () => null,
    view,
  });
  const { html, failures } = await Effect.runPromise(
    HtmlServer.renderToHtml(component, {}),
  );
  for (const failure of failures)
    throw new Error(`${failure.path}: ${Cause.pretty(failure.cause)}`);
  return html;
}
