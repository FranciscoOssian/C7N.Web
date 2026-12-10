#!/usr/bin/env node
/**
 * Skills live in .agents/skills (single source of truth). Different agent tools look in different folders,
 * so this copies them to the folders listed below. Edit TARGETS to match the tools you use
 * (check each tool's docs for its project-level skills folder).
 *
 *   npm run skills:sync
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";

const SOURCE = ".agents/skills";
const TARGETS = [".claude/skills", ".agent/skills"];

if (!existsSync(SOURCE)) {
  console.error(`${SOURCE} not found`);
  process.exit(1);
}
const skills = readdirSync(SOURCE, { withFileTypes: true }).filter((d) => d.isDirectory());
for (const target of TARGETS) {
  mkdirSync(target, { recursive: true });
  for (const s of skills) {
    rmSync(`${target}/${s.name}`, { recursive: true, force: true });
    cpSync(`${SOURCE}/${s.name}`, `${target}/${s.name}`, { recursive: true });
  }
  console.log(`${target}: ${skills.map((s) => s.name).join(", ")}`);
}
