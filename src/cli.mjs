#!/usr/bin/env node
/**
 * @franco/forensic-contracts CLI
 *
 * Commands:
 *   forensic-contracts scan <path> [--require-contracts] [--json]
 *   forensic-contracts source-pin --file <path> --quote "<exact text>" [--json]
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runForensicCodebaseAudit, verifySourcePin } from "./core.mjs";

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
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

  if (cmd === "scan") {
    const target = resolve(String(args._[1] || args.target || "."));
    const requireContracts = Boolean(args["require-contracts"]);
    const report = runForensicCodebaseAudit(target, { requireContracts });

    if (args.json) {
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
    const filePath = resolve(String(args.file || args._[1] || ""));
    const quote = String(args.quote || "");
    const sourceText = readFileSync(filePath, "utf8");
    const res = verifySourcePin({ sourceText, quote, sourceLabel: filePath });

    if (args.json) {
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
