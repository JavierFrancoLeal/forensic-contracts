#!/usr/bin/env node
/**
 * @franco/forensic-contracts CLI
 *
 * Commands:
 *   forensic-contracts scan <path> [--require-contracts] [--json]
 *   forensic-contracts source-pin --file <path> --quote "<exact text>" [--json]
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runForensicCodebaseAudit, verifySourcePin } from "./core.mjs";

function parseBool(val) {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "false" || lower === "0" || lower === "no") return false;
    if (lower === "true" || lower === "1" || lower === "yes") return true;
  }
  return Boolean(val);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const eqIdx = a.indexOf("=");
      if (eqIdx !== -1) {
        args[a.slice(2, eqIdx)] = a.slice(eqIdx + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (!next || next.startsWith("--")) {
          args[key] = true;
        } else {
          args[key] = next;
          i++;
        }
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0] || "help";

  if (cmd === "scan" || cmd === "audit") {
    const target = resolve(String(args._[1] || args.target || args.path || "."));
    if (!existsSync(target)) {
      console.error(`Error: target path does not exist: ${target}`);
      process.exit(1);
    }
    const requireContracts = parseBool(args["require-contracts"]);
    const report = runForensicCodebaseAudit(target, { requireContracts });

    if (parseBool(args.json)) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log("=== FORENSIC CONTRACTS & BLAST-RADIUS CAGE AUDITOR ===");
      console.log(
        `Files scanned: ${report.totalFilesScanned} · Verified contracts: ${report.documentedForensicContractsCount} · Critical blockers: ${report.criticalCount} · Warnings: ${report.warningCount}`
      );
      if (report.findings.length > 0) {
        for (const f of report.findings) {
          console.log(`  [${f.severity}] ${f.file}:${f.line} (${f.ruleId}) — ${f.message}`);
        }
      } else {
        console.log("  ✔ Zero critical findings — all functions obey their declared @blast-radius cage.");
      }
    }
    process.exit(report.passedZeroCriticalBlockers ? 0 : 2);
  }

  if (cmd === "source-pin") {
    const rawFile = String(args.file || args._[1] || "");
    if (!rawFile) {
      console.error("Error: source-pin requires --file <path> and --quote \"<text>\".");
      process.exit(1);
    }
    const filePath = resolve(rawFile);
    if (!existsSync(filePath)) {
      console.error(`Error: source file does not exist: ${filePath}`);
      process.exit(1);
    }
    const quote = String(args.quote || "");
    const sourceText = readFileSync(filePath, "utf8");
    const res = verifySourcePin({ sourceText, quote, sourceLabel: filePath });

    if (parseBool(args.json)) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      const icon = res.verified ? "🟢" : "🔴";
      console.log(`${icon} [${res.tier} / ${res.status}] ${res.reason}`);
    }
    process.exit(res.verified ? 0 : 2);
  }

  console.log(`Usage:
  forensic-contracts scan <file-or-dir> [--require-contracts] [--json]
  forensic-contracts source-pin --file <path> --quote "<exact literal text>" [--json]`);
  process.exit(cmd === "help" || args.help ? 0 : 1);
}

main();
