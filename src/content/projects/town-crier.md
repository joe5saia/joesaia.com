---
name: "Town Crier"
type: "Civic public archive · ETL, RAG, MCP"
stack: ["TypeScript", "Effect", "Cloudflare", "MCP"]
website: "https://towncrierarchive.org/"
image: "../../assets/projects/towncrier.webp"
imageAlt: "Town Crier's homepage, with the headline “Find the record. Read what happened.” and a search box for West Orange meeting records."
highlights:
  - "Preserves agendas, minutes, packets, and supporting documents from the Township Council, Planning Board, and Zoning Board."
  - "Full-text search across more than 16,000 records, filtered by public body, record type, and meeting date."
  - "Covers West Orange, NJ and South Portland, ME, with public access for AI agents and a live archive health report."
order: 2
featured: true
portfolio:
  summary: "Public records. Preserved, searchable, traceable."
  engineering: "Separate preservation from indexing. New text is staged against an immutable document revision and becomes searchable only when indexing completes. The previous indexed revision stays available during processing, keeping search tied to a complete, traceable version of the source."
  layers:
    - name: "Interface"
      tools: "TypeScript · Browser DOM APIs · Vite · LinkeDOM"
    - name: "Application & agent access"
      tools: "Cloudflare Workers · Effect · TypeScript MCP SDK · Zod"
    - name: "Preservation & processing"
      tools: "D1/SQLite FTS5 · R2 · Cloudflare Workflows & Containers · unpdf · Poppler · Tesseract · antiword · Mammoth"
---

A living archive that collects and indexes public meeting documents from local governments, starting with West Orange.
