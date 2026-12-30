#!/usr/bin/env node
/**
 * Structural validator for the skills playbook.
 *
 * Checks:
 * 1. .claude-plugin/marketplace.json is valid and lists every plugin under plugins/, with no version of its own.
 * 2. Every plugin has a plugin.json whose `name` matches its directory and its marketplace entry.
 * 3. Every plugins/<plugin>/skills/<skill>/ has a SKILL.md with frontmatter `name` (matching the directory) and `description`.
 * 4. Skill names are unique across plugins, and every SKILL.md is under 24,000 bytes.
 * 5. Every relative markdown link in plugins/, docs/, and README.md resolves to an existing file.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PLUGINS_DIR = path.join(ROOT, "plugins");
const MARKETPLACE_MANIFEST = path.join(ROOT, ".claude-plugin", "marketplace.json");
const MAX_SKILL_BYTES = 24_000;

const errors = [];
const stats = {
  pluginsChecked: 0,
  skillsChecked: 0,
  markdownFilesChecked: 0,
  linksChecked: 0,
};

function fail(message) {
  errors.push(message);
}

/**
 * Parses top-level `name` and `description` from a SKILL.md YAML frontmatter block.
 */
function parseFrontmatter(content, filePath) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    fail(`${filePath}: missing YAML frontmatter block`);
    return null;
  }

  const lines = match[1].split(/\r?\n/);
  let name = "";
  let descriptionLines = [];
  let inDescription = false;

  for (const line of lines) {
    if (/^[a-zA-Z0-9_-]+:/.test(line)) {
      inDescription = false;
      const sepIndex = line.indexOf(":");
      const key = line.slice(0, sepIndex).trim();
      const rawValue = line.slice(sepIndex + 1).trim();

      if (key === "name") {
        name = rawValue.replace(/^["']|["']$/g, "");
      } else if (key === "description") {
        inDescription = true;
        if (rawValue && ![">-", ">", "|-", "|"].includes(rawValue)) {
          descriptionLines.push(rawValue.replace(/^["']|["']$/g, ""));
        }
      }
      continue;
    }

    if (inDescription && /^\s+/.test(line)) {
      const trimmed = line.trim();
      if (trimmed) {
        descriptionLines.push(trimmed);
      }
    }
  }

  const description = descriptionLines.join(" ").trim();
  return { name, description };
}

/**
 * Recursively collects all .md files under a directory.
 */
function collectMarkdownFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Validates all relative markdown links inside a markdown file.
 */
function validateLinks(filePath) {
  stats.markdownFilesChecked += 1;
  const raw = fs.readFileSync(filePath, "utf8");
  // Strip fenced code blocks so example markdown syntax is not validated as real links.
  const content = raw.replace(/```[\s\S]*?```/g, "");
  const linkRegex = /\[[^\]]+\]\(([^)]+)\)/g;

  for (const match of content.matchAll(linkRegex)) {
    const target = match[1].trim();
    if (
      target.startsWith("http://") ||
      target.startsWith("https://") ||
      target.startsWith("mailto:") ||
      target.startsWith("#")
    ) {
      continue;
    }

    const [relativePath] = target.split("#");
    if (!relativePath) continue;

    stats.linksChecked += 1;
    const resolved = path.resolve(path.dirname(filePath), relativePath);
    if (!fs.existsSync(resolved)) {
      const relFile = path.relative(ROOT, filePath);
      fail(`${relFile}: broken relative link "${target}"`);
    }
  }
}

/**
 * Reads and parses a JSON file. Reports a failure and returns null when it is missing or invalid.
 */
function readJson(filePath) {
  const relPath = path.relative(ROOT, filePath);
  if (!fs.existsSync(filePath)) {
    fail(`Missing ${relPath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    fail(`${relPath}: invalid JSON (${err.message})`);
    return null;
  }
}

/**
 * Lists the names of the directories directly under a path, sorted.
 */
function listDirectories(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

/**
 * Validates marketplace.json and its parity with the plugin directories on disk.
 */
function validateMarketplace(pluginNames) {
  const marketplace = readJson(MARKETPLACE_MANIFEST);
  if (!marketplace) return;

  const label = ".claude-plugin/marketplace.json";
  if (!marketplace.name || typeof marketplace.name !== "string") {
    fail(`${label}: missing string \`name\``);
  }
  if (!marketplace.owner || typeof marketplace.owner.name !== "string" || !marketplace.owner.name.trim()) {
    fail(`${label}: missing \`owner.name\``);
  }
  if (!Array.isArray(marketplace.plugins) || marketplace.plugins.length === 0) {
    fail(`${label}: \`plugins\` must be a non-empty array`);
    return;
  }

  const listed = new Set();
  for (const entry of marketplace.plugins) {
    if (listed.has(entry.name)) fail(`${label}: duplicate plugin "${entry.name}"`);
    listed.add(entry.name);
    if (entry.source !== `./plugins/${entry.name}`) {
      fail(`${label}: plugin "${entry.name}" must have source "./plugins/${entry.name}"`);
    }
    if (!pluginNames.includes(entry.name)) {
      fail(`${label}: plugin directory does not exist for "${entry.name}"`);
    }
    if (entry.version) {
      fail(`${label}: plugin "${entry.name}" must declare \`version\` only in its plugin.json`);
    }
  }
  for (const pluginName of pluginNames) {
    if (!listed.has(pluginName)) fail(`${label}: unlisted plugin directory "${pluginName}"`);
  }
}

/**
 * Validates one skill directory: SKILL.md presence, size, and frontmatter.
 */
function validateSkill(skillDir) {
  stats.skillsChecked += 1;
  const dirName = path.basename(skillDir);
  const skillFile = path.join(skillDir, "SKILL.md");
  const relSkillFile = path.relative(ROOT, skillFile);

  if (!fs.existsSync(skillFile)) {
    fail(`${relSkillFile}: missing SKILL.md`);
    return;
  }

  const byteLength = fs.statSync(skillFile).size;
  if (byteLength > MAX_SKILL_BYTES) {
    fail(`${relSkillFile}: exceeds ${MAX_SKILL_BYTES} bytes (${byteLength} bytes)`);
  }

  const fm = parseFrontmatter(fs.readFileSync(skillFile, "utf8"), relSkillFile);
  if (!fm) return;
  if (!fm.name) {
    fail(`${relSkillFile}: frontmatter missing \`name\``);
  } else if (fm.name !== dirName) {
    fail(`${relSkillFile}: frontmatter \`name\` ("${fm.name}") must match directory "${dirName}"`);
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fm.name)) {
    fail(`${relSkillFile}: frontmatter \`name\` ("${fm.name}") must be lowercase kebab-case`);
  }
  if (!fm.description) {
    fail(`${relSkillFile}: frontmatter missing \`description\``);
  }
}

function main() {
  const pluginNames = listDirectories(PLUGINS_DIR);
  if (pluginNames.length === 0) fail("No plugin directories found under plugins/");
  validateMarketplace(pluginNames);

  const skillOwners = new Map();
  for (const pluginName of pluginNames) {
    stats.pluginsChecked += 1;
    const pluginDir = path.join(PLUGINS_DIR, pluginName);
    const manifest = readJson(path.join(pluginDir, ".claude-plugin", "plugin.json"));
    if (manifest && manifest.name !== pluginName) {
      fail(`plugins/${pluginName}: plugin.json \`name\` ("${manifest.name}") must match the directory`);
    }
    if (manifest && !manifest.version) {
      fail(`plugins/${pluginName}: plugin.json missing \`version\``);
    }

    const skillNames = listDirectories(path.join(pluginDir, "skills"));
    if (skillNames.length === 0) fail(`plugins/${pluginName}: no skills found under skills/`);
    for (const skillName of skillNames) {
      if (skillOwners.has(skillName)) {
        fail(`plugins/${pluginName}: skill "${skillName}" already exists in ${skillOwners.get(skillName)}`);
      }
      skillOwners.set(skillName, pluginName);
      validateSkill(path.join(pluginDir, "skills", skillName));
    }
  }

  const mdFiles = [
    ...collectMarkdownFiles(PLUGINS_DIR),
    ...collectMarkdownFiles(path.join(ROOT, "docs")),
    path.join(ROOT, "README.md"),
  ];
  for (const mdFile of mdFiles) {
    validateLinks(mdFile);
  }

  const summary = `${stats.pluginsChecked} plugins, ${stats.skillsChecked} skills, ${stats.markdownFilesChecked} markdown files, ${stats.linksChecked} relative links`;
  if (errors.length > 0) {
    console.error("Skills playbook validation failed:\n");
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    console.error(`\nChecked ${summary}.`);
    process.exit(1);
  }

  console.log(`Skills playbook validation passed: ${summary} verified.`);
}

main();
