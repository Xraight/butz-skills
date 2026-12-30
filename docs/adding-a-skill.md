# Add a skill to the playbook

Each kind of work is one plugin under `plugins/`. A plugin holds one skill or a group of skills that are used together.

## Add a skill to an existing plugin

1. Create `plugins/<plugin>/skills/<skill>/SKILL.md`. The `name` in its frontmatter must match the directory, in lowercase kebab-case.
2. Write a `description` that says what the skill does and when to use it. Claude decides whether to load the skill from this text alone.
3. Move long reference material to `references/` and link it from `SKILL.md`, so it loads only when needed.
4. Raise `version` in the plugin's `.claude-plugin/plugin.json`. Installed copies update only when it changes.

## Add a new plugin

1. Create `plugins/<plugin>/.claude-plugin/plugin.json` with `name`, `version`, `description`, and `author`.
2. Add its skills under `plugins/<plugin>/skills/`.
3. Add an entry to [marketplace.json](../.claude-plugin/marketplace.json) with the same `name` and `"source": "./plugins/<plugin>"`. Leave `version` out of the entry.
4. Add a row to the table in the [README](../README.md).

## Check it

```bash
docker compose run --rm validate
```

This repository is public. Keep client names, prices, credentials, and content from private repositories out of skills and examples.
