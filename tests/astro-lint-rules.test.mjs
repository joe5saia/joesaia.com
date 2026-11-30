import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkTemplate } from "../lint/astro-templates.mjs";

// The Astro rules ported from eslint-plugin-astro (AGENTS.md, "Lint rules"): the
// oxlint plugin in lint/astro-plugin.mjs and the template checker in
// lint/astro-templates.mjs.

const repo = path.resolve(import.meta.dirname, "..");

/** Runs oxlint with the project config on .astro files; answers "rule@line" for each finding. */
const lint = (files) => {
  const dir = mkdtempSync(path.join(tmpdir(), "astro-lint-"));
  try {
    const paths = Object.entries(files).map(([name, source]) => {
      const file = path.join(dir, name);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, source);
      return file;
    });
    let output;
    try {
      output = execFileSync(
        path.join(repo, "node_modules/.bin/oxlint"),
        ["-c", path.join(repo, "oxlint.config.ts"), "-f", "json", ...paths],
        { cwd: repo, encoding: "utf8" },
      );
    } catch (error) {
      output = error.stdout;
    }
    return JSON.parse(output)
      .diagnostics.filter((d) => d.code.startsWith("astro("))
      .map(
        (d) =>
          `${path.relative(dir, d.filename)}:${d.code}@${d.labels[0].span.line}`,
      )
      .toSorted();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test("no-exports-from-components reports value exports, not Astro's own or types", () => {
  const source = [
    "---",
    "export const helper = 1;",
    "export function getStaticPaths() { return []; }",
    "export const prerender = true;",
    "export type Shape = { a: string };",
    "export interface Props { a: string }",
    "const local = 2;",
    "export { local };",
    "---",
    "<p>{helper}</p>",
  ].join("\n");
  assert.deepEqual(lint({ "pages/a.astro": source }), [
    "pages/a.astro:astro(no-exports-from-components)@2",
    "pages/a.astro:astro(no-exports-from-components)@8",
  ]);
});

test("no-prerender-export-outside-pages reports prerender only outside pages/", () => {
  const source = "---\nexport const prerender = false;\n---\n<p>x</p>\n";
  assert.deepEqual(
    lint({ "components/Card.astro": source, "pages/index.astro": source }),
    ["components/Card.astro:astro(no-prerender-export-outside-pages)@2"],
  );
});

test("the plugin leaves exports in .ts files alone", () => {
  assert.deepEqual(
    lint({ "components/util.ts": "export const helper = 1;\n" }),
    [],
  );
});

const findings = (source) =>
  checkTemplate(source).map((f) => `${f.rule}@${f.line}:${f.column}`);

test("missing-client-only-directive-value needs a framework name", () => {
  const source = [
    "---",
    'import Card from "./Card.astro";',
    "---",
    "<Card client:only />",
    '<Card client:only="react" />',
    "<Card client:load />",
  ].join("\n");
  assert.deepEqual(findings(source), [
    "missing-client-only-directive-value@4:7",
  ]);
});

test("no-conflict-set-directives reports set:html with children, also inside expressions", () => {
  const source = [
    '<div set:html={"<b>x</b>"}>child</div>',
    '<div set:html={"<b>x</b>"}>  <!-- comment -->  </div>',
    '<Fragment set:text="a" />',
    '<ul>{[1].map(() => <li set:text="a">b</li>)}</ul>',
  ].join("\n");
  assert.deepEqual(findings(source), [
    "no-conflict-set-directives@1:6",
    "no-conflict-set-directives@1:28",
    "no-conflict-set-directives@4:24",
    "no-conflict-set-directives@4:37",
  ]);
});

test("no-unused-define-vars-in-style reports variables the CSS never reads", () => {
  const source = [
    "---",
    'const color = "red";',
    'const size = "2px";',
    'const gap = "1rem";',
    "---",
    '<style define:vars={{ color, size, "gap": gap }}>',
    "  /* var(--size) in a comment does not count */",
    "  p { color: var(--color); margin: var(--gap); }",
    "</style>",
  ].join("\n");
  assert.deepEqual(findings(source), ["no-unused-define-vars-in-style@6:30"]);
});
