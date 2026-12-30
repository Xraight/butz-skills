# Landing page playbook for Claude Code

A stack-agnostic Claude Code skill suite for designing, building, and verifying high-impact, visually distinctive, interactive landing pages.

## What is included

The suite contains one orchestrator skill and five sequential phase skills under [skills/](./skills/), packaged as a Claude Code plugin with its manifest at [.claude-plugin/plugin.json](./.claude-plugin/plugin.json).

| Phase | Skill | Purpose | Gate artifact |
| :--- | :--- | :--- | :--- |
| 0 | [landing-page-playbook](./skills/landing-page-playbook/SKILL.md) | Routes the workflow, enforces phase gates, and applies anti-slop guardrails | All phase artifacts |
| 1 | [lp-discovery-and-copy](./skills/lp-discovery-and-copy/SKILL.md) | Defines audience, conversion goal, proof inventory, section map, and final copy | `docs/lp/design-brief.md`, `docs/lp/copy-deck.md` |
| 2 | [lp-art-direction](./skills/lp-art-direction/SKILL.md) | Locks visual direction, typography scale, contrast-checked color tokens, and layout rhythm | `docs/lp/design-system.md` |
| 3 | [lp-interaction-and-motion](./skills/lp-interaction-and-motion/SKILL.md) | Designs interactive modules, GPU-composited motion tokens, and reduced-motion fallbacks | `docs/lp/interaction-spec.md` |
| 4 | [lp-build-architecture](./skills/lp-build-architecture/SKILL.md) | Builds semantic, accessible, responsive, Core Web Vitals-ready code in any stack | Running page / build |
| 5 | [lp-verify-and-polish](./skills/lp-verify-and-polish/SKILL.md) | Verifies live desktop, tablet, and mobile viewports, keyboard navigation, and performance | `docs/lp/verification-report.md` |

## Quick start

Install directly in Claude Code via the marketplace catalog:

```bash
/plugin marketplace add Xraight/landing-page-skill
/plugin install landing-page-playbook@landing-page-skill
```

Or copy the folders in `skills/` into `.claude/skills/` in your target repository, then prompt Claude:

```text
Use the landing-page-playbook skill to build a landing page for [product description].
```

For full installation steps, partial-workflow invocations, and customization tips, read [docs/usage-guide.md](./docs/usage-guide.md). For system design and artifact contracts, read [docs/architecture.md](./docs/architecture.md).

## Validation and visual verification

Run these commands from this directory or from the repository root. The structural skill validator runs only from the root:

```bash
docker compose run --rm validate
```

Run the Playwright visual verifier self-test (proves the probe passes on [good-landing.html](./tests/fixtures/good-landing.html) and catches all 7 seeded defect categories on [broken-landing.html](./tests/fixtures/broken-landing.html)):

```bash
docker compose run --rm test-visual-verifier
```

Audit any running landing page with the containerized Playwright probe (Layer 1 deterministic geometry/contrast checks + Layer 2 annotated screenshots for the Vision Critic):

```bash
docker compose run --rm verify-visual --url http://host.docker.internal:3000 --out ./audit-visual
```

The output folder is created inside `plugins/landing-page-playbook/`, wherever you run the command from.

The validator script [scripts/validate-skills.mjs](../../scripts/validate-skills.mjs) checks the manifests, YAML frontmatter (`name` and `description`), progressive disclosure byte limits (under 24,000 bytes per `SKILL.md`), and every relative markdown link. The visual probe [scripts/verify-visual.mjs](./scripts/verify-visual.mjs) checks horizontal overflow, broken images, console/HTTP errors, sibling overlaps, clipped text, heading scale, WCAG contrast, mobile touch targets, and `prefers-reduced-motion: reduce`.

## CI/CD

[.github/workflows/validate-skills.yml](../../.github/workflows/validate-skills.yml) runs `node scripts/validate-skills.mjs` and `docker compose run --rm test-visual-verifier` automatically on pushes and pull requests to `main`.
