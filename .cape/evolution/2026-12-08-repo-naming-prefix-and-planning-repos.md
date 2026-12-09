# ADR: Functional Prefix Naming, `docker-declare-ri` Cutover & `planning-rt-*` Repositories

**Date:** 2026-12-08  
**Status:** Accepted (Staged with Team)  
**Summary:** Adopts prefix-based repository grouping (`spec-*`, `docker-*`, `tool-*`, `planning-rt-*`, `ai-*`), formalizes the `lod_docker_webserver` → `docker-declare-ri` rename and live host target, and introduces federated `planning-rt-*` workbooks and `ai-rt-superpowers`.

---

## 1. Context

Early `.cape` planning in `2026-10-09-github-ecosystem.md` proposed suffix-based conventions (`*-tool`, `docker-*-demo`), whereas newly created repositories (`spec-linkset-usage-patterns`, `docker-declare-ri`) naturally converged on functional **prefixes**. In addition, preparing concrete VLIZ service adoption towards the January presentation created the need for dedicated planning repositories (`planning-rt-*`) separate from specifications and runtime tools.

---

## 2. Decisions

1. **Standardize on Functional Prefix Grouping:**
   - `spec-*` — Formal ReSpec specifications (e.g., `spec-linkset-usage-patterns`)
   - `docker-*` — Containerized reference demonstrators (e.g., `docker-declare-ri`)
   - `tool-*` — Executable user/developer tools (planned target names: `tool-wrx`, `tool-webmap-er`, `tool-stitch`, `tool-cpurr`; `grmp-*` maintained under `vliz-be-opsci`)
   - `planning-rt-*` — Federated implementation workbooks per system/project cycle (starting with `planning-rt-vliz`; neighbours include `planning-rt-emobon`, `planning-rt-dams`, `planning-rt-scheldemonitor`, `planning-rt-emcm`, and `planning-rt-ref-impl`)
   - `ai-*` — AI agent skill repositories (starting with `ai-rt-superpowers`, structuring `./planning-rt/` and `./declaring-rt/`)
   - `lib-*` / `sdk-*` — Reusable libraries (if needed)
   - Unprefixed core organization repos retained as-is: `radical-transparency-net.github.io`, `semantic-assets`, `visuals-branding-design`.

2. **Formalize `docker-declare-ri` Rename & Hosting Target:**
   - `lod_docker_webserver` is renamed to `docker-declare-ri` across GitHub and documentation.
   - Planned public demo endpoint (with IT): `https://demo-declare.radical-transparency.net/`.

3. **Launch Federated `planning-rt-*` Cycles (`planning-rt-vliz` as Core) & `ai-rt-superpowers`:**
   - Rather than merging unrelated institutional platforms into a single monolith, each adoption wave gets its own `planning-rt-*` cycle opening with an explicit *Scoping & Linking* section (in/out of scope + neighbour cross-links).
   - `planning-rt-vliz` focuses cleanly on the **MareGraph trio** (**MarineInfo**, **MarineRegions**, **Aphia/WoRMS**) plus cross-service `api-catalog.vliz.be` exploration, recording verified empirical baselines, `webmap-ER` designs, and Test-Driven `grmp` suites.
   - Companion neighbour cycles (separate timelines/teams): `planning-rt-emobon` (to be co-designed with EMO-BON colleagues after Jan 19), `planning-rt-dams`, `planning-rt-scheldemonitor`, `planning-rt-emcm`, and `planning-rt-ref-impl` (for revisiting `docker-declare-ri`).
   - `ai-rt-superpowers` (`./planning-rt/` and `./declaring-rt/`) captures both the facilitated planning procedure and developer-time implementation reminders.

4. **Portal Integration of RT × AI & RT-Core:**
   - The `RT × AI` (`Quantify` benchmark / MCP bridge) and `RT-Core` 5-minute starter concepts captured in `.cape/ambition/2026-11-26-strategic-ideas-and-ai-reality-check.md` remain candidates for website integration pending team discussion.

---

## 3. Consequences

- `.cape/context/2026-10-09-github-ecosystem.md` is updated to reflect prefix grouping and `docker-declare-ri`.
- Downstream stale-link cleanups (`lod_docker_webserver` → `docker-declare-ri`, `cedricdcc/wrx` → `radical-transparency-net/wrx`, and eventual `tool-*` renames) should run cleanly once team coordination confirms repository rename timing.
