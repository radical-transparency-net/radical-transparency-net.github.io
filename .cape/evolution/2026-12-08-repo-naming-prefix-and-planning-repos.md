# ADR: Functional Prefix Naming, `docker-declare-ri` Cutover & `planning-rt-*` Repositories

**Date:** 2026-12-08  
**Status:** Accepted (Staged with Team)  
**Summary:** Adopts prefix-based repository grouping (`spec-*`, `docker-*`, `tool-*`, `planning-rt-*`), formalizes the `lod_docker_webserver` → `docker-declare-ri` rename and live host target, and introduces `planning-rt-vliz`.

---

## 1. Context

Early `.cape` planning in `2026-10-09-github-ecosystem.md` proposed suffix-based conventions (`*-tool`, `docker-*-demo`), whereas newly created repositories (`spec-linkset-usage-patterns`, `docker-declare-ri`) naturally converged on functional **prefixes**. In addition, preparing concrete VLIZ service adoption towards the January presentation created the need for dedicated planning repositories (`planning-rt-*`) separate from specifications and runtime tools.

---

## 2. Decisions

1. **Standardize on Functional Prefix Grouping:**
   - `spec-*` — Formal ReSpec specifications (e.g., `spec-linkset-usage-patterns`)
   - `docker-*` — Containerized reference demonstrators (e.g., `docker-declare-ri`)
   - `tool-*` — Executable user/developer tools (planned target names: `tool-wrx`, `tool-webmap-er`, `tool-grmp`, `tool-stitch`, `tool-cpurr`)
   - `planning-rt-*` — Implementation, service-inventory, and pattern-design blueprints for specific organizations/infrastructures (starting with `planning-rt-vliz`)
   - `lib-*` / `sdk-*` — Reusable libraries (planned `lib-rt-core`)
   - Unprefixed core organization repos retained as-is: `radical-transparency-net.github.io`, `semantic-assets`, `visuals-branding-design`.

2. **Formalize `docker-declare-ri` Rename & Hosting Target:**
   - `lod_docker_webserver` is renamed to `docker-declare-ri` across GitHub and documentation.
   - Planned public demo endpoint (with IT): `https://demo-declare.radical-transparency.net/`.

3. **Launch `planning-rt-vliz` & Team-Controlled Pilots:**
   - `planning-rt-vliz` analyses pattern applicability (`RT-P01`–`RT-P10`), candidate profile URIs, central `api-catalog.vliz.be` / `sitemap-index.xml` architecture, and `webmap-ER` / `grmp` workflows across **Aphia/WoRMS**, **MarineInfo**, **MarineRegions**, and early live pilot **EMO-BON (`https://data.emobon.embrc.eu/`)**.

4. **Portal Integration of RT × AI & RT-Core:**
   - The `RT × AI` (`Quantify` benchmark / MCP bridge) and `RT-Core` 5-minute starter concepts captured in `.cape/ambition/2026-11-26-strategic-ideas-and-ai-reality-check.md` remain candidates for website integration pending team discussion.

---

## 3. Consequences

- `.cape/context/2026-10-09-github-ecosystem.md` is updated to reflect prefix grouping and `docker-declare-ri`.
- Downstream stale-link cleanups (`lod_docker_webserver` → `docker-declare-ri`, `cedricdcc/wrx` → `radical-transparency-net/wrx`, and eventual `tool-*` renames) should run cleanly once team coordination confirms repository rename timing.
