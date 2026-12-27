# GitHub Organization & Ecosystem Landscape

**Date:** 2026-10-09  
**Status:** Active Baseline  
**Organization:** [`radical-transparency-net`](https://github.com/radical-transparency-net)  

---

## 1. Ecosystem Repository Taxonomy & Naming Governance

Repository naming across the `radical-transparency-net` organization is governed by functional taxonomy markers rather than ad-hoc names.

### Naming Conventions & Role Categories

All repo names should use kebab-case and stick to lowercase.

We adopt functional **prefix grouping** so related repositories sort and discover cleanly together across `radical-transparency-net`:

| Category | Naming Pattern | Purpose / Role | Current / Previous Name | Canonical Prefix Name |
| :--- | :--- | :--- | :--- | :--- |
| **Gateway / Portal** | `*.github.io` | Canonical landing portal, pattern overview, tools, semantic assets | `radical-transparency-net.github.io` | `radical-transparency-net.github.io` |
| **Specifications** | `spec-*` | Formal ReSpec specifications (`RT-P01`–`RT-P10` linkset usage patterns) | `spec-linkset-usage-patterns` | `spec-linkset-usage-patterns` |
| **Semantic Assets** | `semantic-assets` | Dereferenceable RDF vocabularies, ontologies, and `rtwl:` linksets | `semantic-assets` | `semantic-assets` |
| **Visual Branding** | `visuals-branding-design` | Official *Brugse Schelprand* logo, favicons, hex-lace cartography, and visual guidelines | `visuals-branding-design` | `visuals-branding-design` |
| **Executable Tools** | `tool-*` | Standalone CLI or interactive client tools for extraction, analysis, editing, and verification | `wrx`<br>`webmap-ER` | `tool-wrx`<br>`tool-webmap-er`<br>*(planned: `tool-stitch`, `tool-cpurr`)*<br>*(note: grmp kept at [GitHub:VLIZ-opsci/grmp-](https://github.com/vliz-be-opsci?q=grmp)* ) |
| **Reference Demonstrators** | `docker-*` | Standalone containerized testbeds demonstrating RT patterns and RDF publication | `lod_docker_webserver` | `docker-declare-ri`<br>*(live host: `demo-declare.radical-transparency.net`)* |
| **Implementation Plans** | `planning-rt-*` | Federated organizational/system analysis, service inventories, and rollout workbooks | *(New)* | `planning-rt-vliz` *(VLIZ Core: MareGraph trio)*<br>*(neighbours/planned: `planning-rt-emobon`, `planning-rt-dams`, `planning-rt-scheldemonitor`, `planning-rt-emcm`, `planning-rt-ref-impl`, `planning-rt-emodnet`, `planning-rt-sage`)* |
| **AI Agent Skills** | `ai-*` | Reusable AI assistant skills guiding both RT planning (`planning-rt/`) and developer implementation (`declaring-rt/`) | *(New)* | `ai-rt-superpowers` |
| **Libraries / SDKs** | `lib-*` / `sdk-*` | Reusable protocol parsers, validators, and client SDKs | *(If needed)* | `lib-rt-someexample` |

> [!NOTE]
> The functional **prefix** convention (`spec-*`, `docker-*`, `tool-*`, `planning-rt-*`, `ai-*`) supersedes earlier `-tool` / `-demo` suffix drafts (see `.cape/evolution/2026-12-08-repo-naming-prefix-and-planning-repos.md`). While repository renames (such as `wrx` → `tool-wrx` and `webmap-ER` → `tool-webmap-er`) are staged with the team, GitHub Pages publication paths and downstream references should be updated in a single coordinated sweep. For portal triage mapping, see [Portal Repository Triage & Asset Mapping Registry](2026-11-26-portal-repo-triage.md).

---

## 2. Repository Roles & Responsibilities

```
┌────────────────────────────────────────────────────────────────────────┐
│                        External Incubator                              │
│         eosc-semantic-interop / if-solutions-proposals                 │
│         (Proposals, Position Paper, Linkset Patterns RT-P01..10)       │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │ Graduated into dedicated org
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  radical-transparency-net (Organization)               │
├──────────────────────────────────┬─────────────────────────────────────┤
│ 1. radical-transparency-net.     │ Public gateway, landing portal,     │
│    github.io                     │ theory, developer hub, and roadmap. │
├──────────────────────────────────┼─────────────────────────────────────┤
│ 2. tool-wrx (ex: wrx)            │ Web resource extraction engine      │
│                                  │ (JS/Bun CLI) for automated cascades.│
├──────────────────────────────────┼─────────────────────────────────────┤
│ 3. docker-declare-ri             │ Reference demonstrator testbed      │
│    (ex: lod_docker_webserver)    │ (150 pages, 30 discovery patterns). │
├──────────────────────────────────┼─────────────────────────────────────┤
│ 4. tool-webmap-er (ex: webmap-ER)│ Visual browser-based editor for     │
│                                  │ detecting & bridging pattern gaps.  │
├──────────────────────────────────┼─────────────────────────────────────┤
│ 5. planning-rt-vliz              │ VLIZ Core adoption workbook         │
│    (federated `planning-rt-*`)   │ (MareGraph trio + api-catalog).     │
├──────────────────────────────────┼─────────────────────────────────────┤
│ 6. ai-rt-superpowers             │ AI agent skills (`planning-rt/`     │
│                                  │ & `declaring-rt/`) for RT adoption. │
└──────────────────────────────────┴─────────────────────────────────────┘
```

### 1. `radical-transparency-net.github.io` (Portal Gateway)
* **Role:** The canonical web portal and gateway (`https://radical-transparency.net` / `https://radical-transparency-net.github.io`).
* **Audience:** Researchers, data stewards, software engineers, ontologists, and policy funders.
* **Key Components:** Persona triage doors, architectural theory, interactive CLI simulator, and capacity-building playbooks.

### 2. `wrx` $\rightarrow$ `tool-wrx` (Web Resource Extraction)
* **Role:** Lightweight client library and command-line extraction tool (JS/Bun).
* **Function:** Executes cascading RDF metadata discovery across HTTP resources:
  1. Content Negotiation (`Accept: application/ld+json, text/turtle`)
  2. FAIR Signposting headers (`rel="describedby"`, `rel="profile"`)
  3. RFC 9264 Linksets (`rel="linkset"`)
  4. Embedded HTML scripts (`<script type="application/ld+json">`)
  5. Sitemap & DCAT fallbacks.

### 3. `lod_docker_webserver` $\rightarrow$ `docker-declare-ri` (Reference Demonstrator)
* **Role:** Containerized reference implementation demonstrating RT *DECLARE* patterns and RDF publication (planned live host: `https://demo-declare.radical-transparency.net/`).
* **Function:** Generates and serves a deterministic matrix of 150 simulated resources testing 30 distinct metadata delivery methods across a 2x2 taxonomy (Resource vs. Domain level, Direct vs. Inferenced RDF). Serves as the ground-truth testbed for crawler tools like `tool-wrx`.

### 4. `webmap-ER` $\rightarrow$ `tool-webmap-er` (Pattern Visual Editor)
* **Role:** Visual, didactic browser application.
* **Function:** Assists end-users and data stewards in visually inspecting an asset's web linking topology, detecting missing RT declarations, and interactively weaving conforming linksets.

### 5. `planning-rt-vliz` (VLIZ Core Implementation Workbook)
* **Role:** Inaugural instance of the federated `planning-rt-*` pattern (alongside future domain/system siblings such as `planning-rt-emobon`, `planning-rt-dams`, `planning-rt-scheldemonitor`, `planning-rt-emcm`, and `planning-rt-ref-impl`).
* **Function:** Focuses on the VLIZ Core MareGraph trio (**MarineInfo**, **MarineRegions**, **Aphia/WoRMS**) and cross-service `api-catalog.vliz.be` exploration, recording verified *Before* baselines, `webmap-ER` target designs, and executable `grmp` monitoring suites (`Red → Green`).

### 6. `ai-rt-superpowers` (AI Skills for Planning & Declaring RT)
* **Role:** Shared agent skill repository organized around `./planning-rt/` (guided organizational analysis and service landscaping) and `./declaring-rt/` (developer-time reminders and implementation guidance aligned with organization-specific `planning-rt-*` targets).

---

## 3. Upstream Relationship: The Incubator

* **Origin:** [`eosc-semantic-interop/if-solutions-proposals`](https://github.com/eosc-semantic-interop/if-solutions-proposals) (`proposals/radical-transparency`).
* **Role:** Developed within the EOSC Semantic Interoperability and SAGE / Green Deal Dataspace context by VLIZ and partners. This is where the 10 Linkset Usage Patterns (`RT-P01` to `RT-P10`) and foundational position papers were drafted.
* **Transition Plan:** The finalized patterns and reference documentation are transitioning from the incubator into this canonical organization.

---

## 4. Local Development Convenience: The `../parent-org` Symlink

To facilitate co-development across related repositories without complex multi-repo tooling, contributors can maintain sibling git clones in a common parent directory. 

A local symbolic link named `parent-org` pointing to `../` allows quick local access to sibling repositories:
```bash
# Example local directory structure
├── parent-directory/
│   ├── radical-transparency-net.github.io/
│   ├── docker-declare-ri/        # (ex: lod_docker_webserver)
│   ├── planning-rt-vliz/         # VLIZ Core rollout workbook
│   ├── ai-rt-superpowers/        # Agent skills (planning-rt/, declaring-rt/)
│   ├── wrx/                      # (planned: tool-wrx)
│   ├── webmap-ER/                # (planned: tool-webmap-er)
│   └── if-solutions-proposals/
```
* **Git Policy:** The `parent-org` symlink is strictly ignored in `.gitignore` to prevent committing machine-dependent local path assumptions.
