// The oxlint JS plugin `astro` (oxlint.config.ts): eslint-plugin-astro's recommended
// rules that read only the frontmatter, ported because oxlint has no Astro rules.
// oxlint gives a JS plugin only the frontmatter of an .astro file, so the rules on
// the template live in lint/astro-templates.mjs. The deprecated Astro APIs are
// built-in rules in oxlint.config.ts.

/** Exports Astro reads from a component; any other value export breaks the build. */
const allowedExports = new Set(["getStaticPaths", "partial", "prerender"]);

const isAstroFile = (context) => context.filename.endsWith(".astro");

/** `export const a = 1, b = 2` or `export function f() {}`: the names it declares. */
const declaredNames = (declaration) => {
  if (declaration.type === "VariableDeclaration") {
    return declaration.declarations.map((declarator) =>
      declarator.id.type === "Identifier" ? declarator.id.name : undefined,
    );
  }
  return [declaration.id?.name];
};

const isTypeDeclaration = (declaration) =>
  declaration.type.startsWith("TS") && !declaration.type.endsWith("Expression");

const noExportsFromComponents = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow value exports from .astro files, except getStaticPaths, partial and prerender",
    },
    messages: {
      disallowExport: "Exporting values from components is not allowed.",
    },
  },
  create(context) {
    if (!isAstroFile(context)) {
      return {};
    }
    const checkDeclaration = (node, declaration) => {
      if (declaration === null || isTypeDeclaration(declaration)) {
        return;
      }
      if (
        declaredNames(declaration).every((name) => allowedExports.has(name))
      ) {
        return;
      }
      context.report({ node, messageId: "disallowExport" });
    };
    return {
      ExportAllDeclaration(node) {
        if (node.exportKind !== "type") {
          context.report({ node, messageId: "disallowExport" });
        }
      },
      ExportDefaultDeclaration(node) {
        // A default export has no name Astro reads, so only a type passes.
        if (!isTypeDeclaration(node.declaration)) {
          context.report({ node, messageId: "disallowExport" });
        }
      },
      ExportNamedDeclaration(node) {
        if (node.exportKind === "type") {
          return;
        }
        checkDeclaration(node, node.declaration);
        for (const specifier of node.specifiers) {
          const name = specifier.exported.name ?? specifier.exported.value;
          if (specifier.exportKind !== "type" && !allowedExports.has(name)) {
            context.report({ node: specifier, messageId: "disallowExport" });
          }
        }
      },
    };
  },
};

const pagesDirectory = /(?:^|[/\\])pages[/\\]/;

const noPrerenderExportOutsidePages = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow `export const prerender` in .astro files outside a pages/ directory",
    },
    messages: {
      outsidePages:
        "'prerender' export is only valid inside a pages/ directory.",
    },
  },
  create(context) {
    if (!isAstroFile(context) || pagesDirectory.test(context.filename)) {
      return {};
    }
    return {
      ExportNamedDeclaration(node) {
        if (node.exportKind === "type") {
          return;
        }
        if (
          node.declaration?.type === "VariableDeclaration" &&
          declaredNames(node.declaration).includes("prerender")
        ) {
          context.report({ node, messageId: "outsidePages" });
        }
        for (const specifier of node.specifiers) {
          if (
            specifier.exportKind !== "type" &&
            specifier.exported.name === "prerender"
          ) {
            context.report({ node: specifier, messageId: "outsidePages" });
          }
        }
      },
    };
  },
};

export default {
  meta: { name: "astro" },
  rules: {
    "no-exports-from-components": noExportsFromComponents,
    "no-prerender-export-outside-pages": noPrerenderExportOutsidePages,
  },
};
