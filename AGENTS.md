# Architecture rules

- Keep each reading chart in its own focused module over the shared ChartFrame and aggregate totals in the pure reading helpers so monthly, yearly, and headline values share the same finish-date rules.

- Serve Reading History at `/` and `/reading`, and the highlight graph at `/graph`; book highlight links target `/graph` so the home page opens the reading dashboard.

- Use the shared AppHeader on both reading and graph pages so primary navigation stays in the same position; keep graph-specific controls below it.

- Keep connection summaries and highlight embeddings server-only: browsers request individual results through edge functions, never query the cache tables directly, so the public graph does not expose the full stored history.
- Key embedding cache entries by server-computed model/content hashes and insert without replacing existing entries; caller-provided highlight IDs are response labels only, preventing cache tampering.- Serve highlights from the server-only `readwise_snapshots` copy; refresh it in the background when older than 24h, so visitors never wait on Readwise pagination.
- Keep `.env` tracked in git: it holds only publishable Cloud keys and the published build needs it (untracking it broke the live site).
- Serve the reading dashboard through server-only reading snapshots with a managed daily authenticated callback; exclude private/deleted books and preserve provider fields rather than inventing genre or progress data.
- Allow manual reading refreshes to await snapshot replacement, with a shared five-minute freshness floor to limit Readwise requests; keep normal loads cached and refetch active other years after refreshing.
- Resolve selected reading-book details from the current shelf by ID rather than storing a book copy, so refreshed shelves cannot retain removed or outdated details.
- Draw the year's spiral with the plain 2D canvas helpers in `src/lib/spiral.ts`, not a 3D library, and in the climb load covers only up to a few books ahead of the one in view, so it stays light on phones. Keep the climb's featured cover at one fixed place and size (`steady`), so it holds still as the books change.
- Keep reading calculations in a pure module and match Books API records to highlight sources by normalized titles, never by IDs from different APIs.
- Read finish dates as Singapore calendar days through `finishDate`, in the app and the edge function alike; Readwise often stores Singapore midnight, which is the previous day in UTC.
- Give each finished book one of the eight genres in `supabase/functions/_shared/book-genres.ts`. The hand-sorted list there always wins; the daily sync may ask AI to sort the rest from that closed list only, saves each answer in the `ai-genres` reading snapshot, and leaves "unsure" books unclassified. Never ask from a visitor's request, and never invent progress.
- Use the public catalog's label only until a book has been sorted: enrich reading genres from batched public ISBN catalog lookups cached per year; leave unmatched subjects unclassified and never send account credentials to the catalog.
- Keep source and cross-source graph colours in `src/lib/colors.ts` so canvas nodes, links and legend use one palette.

- Keep the shared night-shelf palette in src/index.css, genre colours in `src/lib/genre-colors.ts` and the monthly header skies in `src/lib/sky.ts`. The app is dark only. Genre colours mark books and never sources, which stay in `src/lib/colors.ts`.

- Keep the larger highlight snapshot server-only; bound visible graphs to whole-source pages (split only oversized sources), request embeddings only for visible highlights, and use linear same-source edges so collection size does not multiply graph work.
- Analyse themes through an edge function that takes highlight IDs only and reads text from the server-only snapshot, so the public endpoint cannot be used to send arbitrary text to the AI Gateway; call the Gateway through its SDK with types in `supabase/functions/_shared/ai-gateway`.
