# Skills playbook

Xraight's collection of Claude Code skills. Each plugin covers one kind of work and installs on its own.

| Plugin | Use it to | Skills |
| :--- | :--- | :--- |
| [landing-page-playbook](./plugins/landing-page-playbook/README.md) | Design, build, and verify a landing page | 6: an orchestrator and five phases |
| [research-playbook](./plugins/research-playbook/skills/research-playbook/SKILL.md) | Research a question, compare methods, estimate, and deliver a sourced report | 1 |

## Install

In Claude Code, add the marketplace once and install the plugins you want:

```bash
/plugin marketplace add Xraight/landing-page-skill
/plugin install landing-page-playbook@landing-page-skill
/plugin install research-playbook@landing-page-skill
```

To use a skill without the marketplace, copy its folder from `plugins/<plugin>/skills/` to `~/.claude/skills/`. Copy all six landing page folders together, because they link to each other.

If you installed `landing-page-playbook` before the repository was reorganized, run `/plugin marketplace update landing-page-skill` and then `claude plugin update landing-page-playbook@landing-page-skill` in your shell.

## Repository layout

```text
.claude-plugin/marketplace.json   catalog of plugins
plugins/<plugin>/                 one plugin: manifest, skills, and its own docs and tools
scripts/validate-skills.mjs       checks every plugin
docs/adding-a-skill.md            how to add a skill or a plugin
```

## Validate

```bash
docker compose run --rm validate
docker compose run --rm test-visual-verifier
```

The first command checks manifests, frontmatter, skill size, and relative links in every plugin. The second tests the landing page visual verifier. Both run in CI on pull requests to `main`.

To add your own, read [docs/adding-a-skill.md](./docs/adding-a-skill.md).
