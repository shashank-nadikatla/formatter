# JSON Path Finder

A local-first developer utility for working with JSON, XML, YAML, and Java-style
POJO `toString()` payloads. Validate, prettify, search by key, and convert
between formats — all in the browser, all off the main thread.

## Features

- **Validate / prettify JSON** with one click; if parsing fails the editor still
  pretty-prints the raw text Postman-style so you can see what's there.
- **Compact / expand** JSON or XML.
- **Sort JSON keys** A→Z or Z→A (deep).
- **Search by key** — type a key, press Enter, get every JSON path where it
  appears. Paths use dot-and-bracket notation:
  - `users[0].email`
  - `meta.tags[1]`
  - Root keys have no leading dot.
- **One-click conversions**
  - JSON → YAML
  - JSON-stringified → JSON (handles single quotes, unquoted keys, trailing
    commas, and double-stringified blobs)
  - Java POJO `toString()` → JSON (Lombok-style; handles both `User(id=1)` and
    `User{id=1}`, plus nested forms)
  - XML → JSON (with XML entity decoding and `@`-prefixed attributes, `#text`
    for mixed content)
- **Upload** `.json` or `.xml` files (≤ 20 MB).
- **Copy / download** any panel's content.
- **Keyboard shortcuts** (inside the editor)
  - `Ctrl+I` — Format (JSON or XML, depending on mode)
  - `Ctrl+Shift+I` — Compact (JSON mode)
- **Per-panel error boundary** — a crash inside the YAML / parsed-JSON /
  results panel shows an inline "Dismiss" card instead of taking down the whole
  app.

## Stack

- **React 19** + **TypeScript 6** (Vite 8)
- **Tailwind CSS v4** via the `@tailwindcss/vite` plugin — no separate
  `tailwind.config.js`; theme tokens live in `src/index.css` under `@theme`.
- **Monaco Editor** (`@monaco-editor/react` 4.7 + `monaco-editor` 0.55)
- **lucide-react** icons

## Architecture

All heavy work — JSON parsing, key-path search, XML formatting / validation,
YAML conversion, XML → JSON — runs inside a **dedicated Web Worker**
(`src/workers/jsonWorker.ts`) so the main UI thread is never blocked, even on
multi-MB documents.

The worker dispatches via a typed handler dictionary keyed by message type, so
adding a new operation is a one-line addition rather than a new `if`-branch.

```text
src/
├── App.tsx                       application shell + header
├── main.tsx                      ReactDOM root
├── index.css                     Tailwind v4 theme tokens + animations
├── constants.ts                  size / debounce / toast constants
├── components/
│   ├── JsonPathFinder.tsx        orchestrator (state, worker calls, layout)
│   ├── Editor/EditorToolbar.tsx  toolbar (memoised; accepts grouped props)
│   ├── Panels/
│   │   ├── ResultsPanel.tsx      matched-path list with expandable values
│   │   ├── ReadOnlyEditorPanel.tsx  shared shell for YAML/JSON output panels
│   │   ├── JsonOutputPanel.tsx
│   │   └── YamlPanel.tsx
│   └── ui/                       DownloadModal, ErrorBoundary, Toast, styles
├── hooks/
│   ├── useJsonWorker.ts          id-keyed request/response worker hook
│   └── useTransientFlag.ts       boolean flag that auto-resets with cleanup
├── utils/                        pure converters (no React imports)
│   ├── findPaths.ts              iterative-DFS key search
│   ├── formatJsonRaw.ts          Postman-style char-by-char beautifier
│   ├── formatXml.ts
│   ├── jsonToYaml.ts
│   ├── parsePojo.ts              Java POJO recursive-descent parser
│   ├── validateXml.ts
│   └── xmlToJson.ts
└── workers/jsonWorker.ts         off-thread dispatcher
```

## Stringified-JSON unwrap

The "Convert to JSON" button tries, in order, and surfaces the last underlying
error if all three fail:

1. `JSON.parse` — and one more `JSON.parse` if the first result is itself a
   JSON string (handles doubly-stringified payloads).
2. **Relaxed JSON** — single quotes → double, unquoted keys → quoted, trailing
   commas stripped.
3. **Java POJO `toString()`** — Lombok-style `User(id=1, name=John,
   addresses=[Address(city=NY)])` or `User{id=1, ...}`.

## Limits

| Behaviour | Value |
| --- | --- |
| File upload — hard cap | 20 MB |
| File upload — auto pretty-print threshold | 5 MB (above this, file is loaded raw; click Format to prettify) |
| Editor → ref sync — debounce | 600 ms |
| Editor → ref sync — skipped above | 500 KB (Format/Compact still works; only the live ref is suspended) |
| Editor fast-path threshold | 1 MB (above this, `setValue` is used instead of incremental edits — undo history resets) |

## Requirements

- **Node 22 or newer** — active LTS as of mid-2026; enforced via
  `package.json#engines`.
- A modern browser with Web Worker support (any Chromium / Firefox / Safari
  from the last few years).

## Scripts

```bash
npm i                 # install
npm run dev           # Vite dev server on http://localhost:5173 (strictPort)
npm run build         # tsc -b && vite build  →  dist/
npm run type-check    # tsc -b --noEmit       (no build artefacts produced)
npm run preview       # preview dist/ on http://localhost:5173 (strictPort)
```

The dev / preview server is pinned via `strictPort: true`, so if port 5173 is
in use Vite will fail instead of silently picking another port.

There is no separate lint or format script — TypeScript's strict mode plus the
`noUnusedLocals` / `noUnusedParameters` / `noImplicitReturns` flags catch most
of what a linter would.

## Project layout convention

- `src/utils/**` — pure, side-effect-free converters; no React imports. These
  are the files most worth porting elsewhere.
- `src/workers/jsonWorker.ts` — the only place that owns dispatch; adding a new
  operation means adding one entry to the `handlers` map and one variant to the
  `WorkerRequest` union.
- `src/components/**` — UI-only; never imports from `workers/` directly,
  always goes through `useJsonWorker`.
- `src/constants.ts` — every size threshold and timeout. Don't sprinkle magic
  numbers; add a named constant.

## Docker

The image runs Nginx as an **unprivileged user** (UID 101) and listens on
port `80` inside the container, so it needs no root capabilities at runtime.

```bash
docker build -t json-path-finder .
docker run --rm -p 80:80 json-path-finder
# open http://localhost:80
```

## Testing

There is no test suite — this is a personal/local tool. If you add features
that touch `utils/` (pure functions, no DOM dependency), please consider
including a small `vitest` block; the code is structured to make that easy.

## License

Personal/local project; no license declared.
