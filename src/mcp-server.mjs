#!/usr/bin/env node
/**
 * @franco/forensic-contracts MCP Server (stdio JSON-RPC 2.0)
 *
 * Exposes 3 deterministic forensic verification tools for AI coding agents:
 * - forensic_audit_codebase: Scans a file or directory for @forensic-contract headers,
 *   enforces @blast-radius cages (no-network, no-fs, no-shell, pure), and detects
 *   forbidden dangerous primitives (eval, new Function, nodeIntegration:true, raw exec).
 * - forensic_verify_source_pin: Verifies character-by-character that a cited quote
 *   exists literally in the source file (rejects paraphrases as RED_PARAPHRASE).
 * - forensic_generate_contract_stub: Generates a canonical 5-line @forensic-contract
 *   JSDoc / Python docstring header ready to paste above a critical function.
 */
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runForensicCodebaseAudit, verifySourcePin } from "./core.mjs";

const TOOLS = [
  {
    name: "forensic_audit_codebase",
    description:
      "Scan a file or directory for 5-line @forensic-contract headers (@id, @origin, @invariant, @blast-radius, @golden-test), enforce @blast-radius cages against the actual function body, and block dangerous primitives (eval, new Function, raw exec).",
    inputSchema: {
      type: "object",
      properties: {
        targetPath: { type: "string", description: "File or directory path to audit" },
        requireContracts: {
          type: "boolean",
          description: "Emit WARNING_AUDIT on files with zero @forensic-contract blocks",
        },
      },
      required: ["targetPath"],
    },
  },
  {
    name: "forensic_verify_source_pin",
    description:
      "Character-by-character literal quote verifier (sourcePin). Confirms that a quote cited by an AI agent exists literally in the target document; paraphrases go RED.",
    inputSchema: {
      type: "object",
      properties: {
        filePath: { type: "string", description: "Path to the original source file or document" },
        quote: { type: "string", description: "Exact literal quote to verify via includes()" },
      },
      required: ["filePath", "quote"],
    },
  },
  {
    name: "forensic_generate_contract_stub",
    description: "Generate a formatted 5-line @forensic-contract header block for JS/TS or Python.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Stable function contract ID (e.g. FN-SEC-004)" },
        origin: { type: "string", description: "Provenance / co-design / incident ID" },
        invariant: { type: "string", description: "Law the function must never break" },
        blastRadius: {
          type: "string",
          description: "Allowed/forbidden side effects (e.g. 'pure, zero-network, no-fs, no-shell')",
        },
        goldenTest: { type: "string", description: "Canonical input -> expected output" },
        language: { type: "string", enum: ["js", "py"], description: "Comment syntax style ('js' or 'py')" },
      },
      required: ["id", "origin", "invariant", "blastRadius", "goldenTest"],
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = createInterface({ input: process.stdin, terminal: false });

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch (err) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: `Parse error: ${err.message}` } });
    return;
  }
  if (!req || typeof req !== "object" || Array.isArray(req)) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } });
    return;
  }

  const { id, method, params } = req;

  if (method === "initialize") {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "forensic-contracts", version: "1.0.1" },
      },
    });
    return;
  }

  if (method === "notifications/initialized") return;

  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    return;
  }

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};

    try {
      if (name === "forensic_audit_codebase") {
        const target = resolve(String(args.targetPath || "."));
        const report = runForensicCodebaseAudit(target, {
          requireContracts: Boolean(args.requireContracts),
        });
        send({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            isError: !report.passedZeroCriticalBlockers,
          },
        });
        return;
      }

      if (name === "forensic_verify_source_pin") {
        const fp = resolve(String(args.filePath || ""));
        const sourceText = readFileSync(fp, "utf8");
        const res = verifySourcePin({
          sourceText,
          quote: String(args.quote || ""),
          sourceLabel: fp,
        });
        send({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(res, null, 2) }],
            isError: !res.verified,
          },
        });
        return;
      }

      if (name === "forensic_generate_contract_stub") {
        const lang = args.language === "py" ? "py" : "js";
        const stub =
          lang === "py"
            ? `"""\n@forensic-contract\n@id ${args.id}\n@origin ${args.origin}\n@invariant ${args.invariant}\n@blast-radius ${args.blastRadius}\n@golden-test ${args.goldenTest}\n"""`
            : `/**\n * @forensic-contract\n * @id ${args.id}\n * @origin ${args.origin}\n * @invariant ${args.invariant}\n * @blast-radius ${args.blastRadius}\n * @golden-test ${args.goldenTest}\n */`;
        send({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: stub }],
          },
        });
        return;
      }

      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${name}` },
      });
    } catch (err) {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: String(err?.message || err) },
      });
    }
    return;
  }

  if (id !== undefined) {
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
});
