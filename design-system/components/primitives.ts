import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";

type H = Html.H<never>;
type Size = "small" | "medium";
interface ButtonProps {
  ariaLabel?: string;
  class?: string;
  disabled?: boolean;
  download?: boolean | string;
  form?: string;
  href?: string;
  id?: string;
  icon?: View.Content<never>;
  loading?: boolean;
  loadingLabel?: string;
  name?: string;
  rel?: string;
  size?: Size;
  target?: string;
  type?: "button" | "submit" | "reset";
  value?: string;
  variant?: "primary" | "secondary" | "quiet";
}

export function Button(h: H, p: ButtonProps, label: string) {
  const disabled = p.disabled || p.loading;
  const control = p.href
    ? h.a.attrs({
        href: disabled ? undefined : p.href,
        target: p.target,
        rel: p.target === "_blank" ? (p.rel ?? "noopener") : p.rel,
        download:
          disabled || !p.download
            ? undefined
            : p.download === true
              ? ""
              : p.download,
        "aria-disabled": disabled ? "true" : undefined,
        tabindex: disabled ? "-1" : undefined,
      })
    : h.button.attrs({
        type: p.type ?? "button",
        disabled: disabled ? "" : undefined,
        name: p.name,
        value: p.value,
        form: p.form,
      });
  return control
    .class(
      "ds-button",
      `ds-button--${p.variant ?? "secondary"}`,
      `ds-button--${p.size ?? "medium"}`,
      p.class,
    )
    .attrs({
      id: p.id,
      "aria-label": p.ariaLabel,
      "aria-busy": p.loading ? "true" : undefined,
      "data-loading": p.loading ? "true" : undefined,
    })
    .children(
      h.span.class("ds-button__label").children(label),
      p.icon &&
        h.span
          .class("ds-button__icon")
          .attr("aria-hidden", "true")
          .children(p.icon),
      p.loading &&
        h.span.class("ds-button__loader").attr("aria-hidden", "true"),
      p.loading &&
        h.span
          .class("ds-button__sr-only")
          .children(p.loadingLabel ?? "Loading"),
    );
}

export function Badge(
  h: H,
  p: {
    tone?: "neutral" | "accent";
    size?: Size;
    class?: string;
    icon?: View.Content<never>;
  },
  label: string,
) {
  if (!label) return null;
  return h.span
    .class(
      "ds-badge",
      `ds-badge--${p.tone ?? "accent"}`,
      `ds-badge--${p.size ?? "small"}`,
      p.class,
    )
    .children(
      p.icon &&
        h.span
          .class("ds-badge__icon")
          .attr("aria-hidden", "true")
          .children(p.icon),
      label,
    );
}

export function Eyebrow(
  h: H,
  p: { as?: "p" | "span" | "h2" | "h3"; class?: string; id?: string },
  label: string,
) {
  return h[p.as ?? "p"]
    .class("ds-eyebrow", p.class)
    .attr("id", p.id)
    .children(label);
}

export function Divider(
  h: H,
  p: {
    class?: string;
    orientation?: "horizontal" | "vertical";
    decorative?: boolean;
  },
) {
  const orientation = p.orientation ?? "horizontal";
  return h.div
    .class("ds-divider", `ds-divider--${orientation}`, p.class)
    .attrs(
      p.decorative === false
        ? { role: "separator", "aria-orientation": orientation }
        : { "aria-hidden": "true" },
    );
}
