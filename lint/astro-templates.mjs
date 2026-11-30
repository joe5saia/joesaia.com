// eslint-plugin-astro's recommended rules on the template of an .astro file, which
// oxlint does not show to a JS plugin (it lints only the frontmatter and <script>s).
// `npm run lint` runs this after oxlint: `node lint/astro-templates.mjs [files...]`
// checks the given files, or every .astro file under src/ and design-system/.
// It parses with @astrojs/compiler-rs, the parser Astro itself builds with.

import { parse } from "@astrojs/compiler-rs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const attributeName = (attribute) =>
  attribute.type === "JSXAttribute" && attribute.name.type === "JSXIdentifier"
    ? attribute.name.name
    : undefined;

const findAttribute = (element, name) =>
  element.openingElement.attributes.find(
    (attribute) => attributeName(attribute) === name,
  );

const isBlankText = (child) =>
  child.type === "JSXText" && child.value.trim() === "";

/** Yields each JSX element of the template, including those inside expressions. */
function* elementsOf(node) {
  if (Array.isArray(node)) {
    for (const item of node) {
      yield* elementsOf(item);
    }
    return;
  }
  if (node === null || typeof node !== "object") {
    return;
  }
  if (node.type === "JSXElement") {
    yield node;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key !== "frontmatter") {
      yield* elementsOf(value);
    }
  }
}

// missing-client-only-directive-value: without a framework name, the build fails
// with NoClientOnlyHint when it renders the page.
const checkClientOnly = (element, report) => {
  const attribute = findAttribute(element, "client:only");
  if (
    attribute !== undefined &&
    !(
      attribute.value?.type === "Literal" &&
      typeof attribute.value.value === "string"
    )
  ) {
    report(
      "missing-client-only-directive-value",
      attribute,
      "`client:only` directive is missing a value",
    );
  }
};

// no-conflict-set-directives: set:html or set:text replaces the children, and
// the build drops them without a warning.
const checkSetDirectives = (element, report) => {
  const directives = element.openingElement.attributes.filter((attribute) =>
    ["set:html", "set:text"].includes(attributeName(attribute)),
  );
  if (directives.length === 0) {
    return;
  }
  const children = element.children.filter(
    (child) => child.type !== "AstroComment" && !isBlankText(child),
  );
  const parts = directives.map((attribute) => ({
    node: attribute,
    name: `'${attributeName(attribute)}'`,
  }));
  if (children.length > 0) {
    parts.push({ node: children[0], name: "child contents" });
  }
  if (parts.length < 2) {
    return;
  }
  for (const part of parts) {
    const others = parts
      .filter((other) => other !== part)
      .map((other) => other.name);
    report(
      "no-conflict-set-directives",
      part.node,
      `${part.name} conflicts with ${others.join(", and ")}.`,
    );
  }
};

/** The name of a property of `define:vars={{ ... }}`, when it is written out. */
const propertyName = (property) => {
  if (property.type !== "Property") {
    return undefined;
  }
  if (!property.computed && property.key.type === "Identifier") {
    return property.key.name;
  }
  return property.key.type === "Literal" &&
    typeof property.key.value === "string"
    ? property.key.value
    : undefined;
};

// no-unused-define-vars-in-style: each variable of define:vars on a <style>
// becomes a CSS custom property; one the CSS never reads is dead code.
const checkDefineVars = (element, report) => {
  if (element.openingElement.name.name !== "style") {
    return;
  }
  const attribute = findAttribute(element, "define:vars");
  const object = attribute?.value?.expression;
  if (object?.type !== "ObjectExpression" || element.children.length !== 1) {
    return;
  }
  const [text] = element.children;
  if (text.type !== "JSXText") {
    return;
  }
  const css = text.value.replaceAll(/\/\*[\s\S]*?\*\//g, "");
  const used = new Set(
    [...css.matchAll(/--([\w-]+)/g)].map((match) => match[1]),
  );
  for (const property of object.properties) {
    const name = propertyName(property);
    if (name !== undefined && !used.has(name)) {
      report(
        "no-unused-define-vars-in-style",
        property.key,
        `'${name}' is defined but never used.`,
      );
    }
  }
};

/** Line and column (both from 1) of an offset in the source. */
const positionOf = (source, offset) => {
  const before = source.slice(0, offset).split("\n");
  return { line: before.length, column: before.at(-1).length + 1 };
};

/** The findings of the template rules in one .astro source. */
export const checkTemplate = (source) => {
  const findings = [];
  const report = (rule, node, message) =>
    findings.push({ rule, message, ...positionOf(source, node.start) });
  for (const element of elementsOf(parse(source).ast)) {
    checkClientOnly(element, report);
    checkSetDirectives(element, report);
    checkDefineVars(element, report);
  }
  return findings.toSorted((a, b) => a.line - b.line || a.column - b.column);
};

const astroFilesUnder = async (directory) => {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".astro"))
    .map((entry) => path.join(entry.parentPath, entry.name));
};

if (import.meta.main) {
  const files =
    process.argv.length > 2
      ? process.argv.slice(2)
      : [
          ...(await astroFilesUnder("src")),
          ...(await astroFilesUnder("design-system")),
        ].toSorted();
  let count = 0;
  for (const file of files) {
    for (const finding of checkTemplate(await readFile(file, "utf8"))) {
      count += 1;
      console.error(
        `${file}:${finding.line}:${finding.column}: error astro(${finding.rule}): ${finding.message}`,
      );
    }
  }
  console.log(
    `Checked the templates of ${files.length} .astro files: ${count} problems.`,
  );
  process.exitCode = count === 0 ? 0 : 1;
}
