---
name: forensic-contracts
description: Enforce 5-line @forensic-contract headers (@id, @origin, @invariant, @blast-radius, @golden-test), deterministic blast-radius cages (pure, zero-network, no-fs, no-shell), and character-by-character literal sourcePin verification on AI-authored code.
---

# Forensic Contracts — Code That Explains Itself & Enforces Its Blast-Radius Cage

In post-AI software engineering, AI writes the code, and a human (or second-hemisphere auditor) must reconstruct **how and why** it was written in hours, not weeks.

## 1. The 5-Line Forensic Contract (`@forensic-contract`)

Place a 5-line machine-verified contract above every critical function:

```javascript
/**
 * @forensic-contract
 * @id FN-SEC-004
 * @origin CoDesigned-With-Founder (CASE-014)
 * @invariant Cent-level tax reconciliation: lines === subtotal === total
 * @blast-radius pure, zero-network, no-fs, no-shell
 * @golden-test reconcileInvoice({ subtotal: 100 }) -> { total: 114.98 }
 */
```

## 2. The Blast-Radius Cage Gate (Run Before Every Commit)

Run the deterministic scanner before committing:

```bash
node src/cli.mjs scan path/to/src --require-contracts
```

If a function declares `@blast-radius pure, zero-network, no-fs` in its header, the scanner inspects the actual function body and blocks the commit (`CRITICAL_BLOCKER`, exit `2`) if the body calls `fetch()`, `writeFileSync()`, `eval()`, `new Function()`, or `child_process.exec()`.

## 3. The Literal `sourcePin` Rule (Never Sign a Paraphrase)

When citing a legal clause, specification, or source file, never paraphrase. Verify the quote character-by-character against the source document:

```bash
node src/cli.mjs source-pin --file path/to/doc.md --quote "exact literal substring"
```

A paraphrase exits `2` (`RED_PARAPHRASE`).
