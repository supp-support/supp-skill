#!/usr/bin/env node

import { cpSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = join(__dirname, "skills", "supp");
const target = join(homedir(), ".claude", "skills", "supp");

mkdirSync(join(homedir(), ".claude", "skills"), { recursive: true });

const existed = existsSync(target);
cpSync(source, target, { recursive: true });

if (existed) {
  console.log("Updated Supp skill at ~/.claude/skills/supp/");
} else {
  console.log("Installed Supp skill to ~/.claude/skills/supp/");
}
console.log('Use "/supp" in Claude Code to get started.');
