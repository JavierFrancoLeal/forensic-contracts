# Code Archaeology for AI-Written Software: Why Comments Must Become Executable Cages

In the pre-AI era, humans spent hours writing code and minutes reading it. In the post-AI era, the ratio has inverted: **AI agents generate thousands of lines of code in seconds, and human engineers spend days performing code archaeology to reconstruct *why* a function exists and *what* it is allowed to touch.**

Traditional JSDoc or Python docstrings fail this test because they are passive prose: an LLM can write `// Pure helper function` above a block of code while quietly calling `fetch()` or `fs.writeFileSync()` inside the function body.

`forensic-contracts` turns function headers and document citations into **deterministic, commit-blocking cages**.

---

## 1. The 5-Line Forensic Contract (`@forensic-contract`)

Every critical function carries a 5-line machine-readable header:

```javascript
/**
 * @forensic-contract
 * @id FN-SEC-004
 * @origin CoDesigned-With-Founder (CASE-014)
 * @invariant Cent-level arithmetic: sum(lineItems) === subtotal
 * @blast-radius pure, zero-network, no-fs, no-shell
 * @golden-test reconcile([40.00, 60.00]) -> 100.00
 */
```

- **`@id`** gives the function a stable forensic identifier across refactors.
- **`@origin`** links the function to the human decision or postmortem (`CASE-NNN`) that created it.
- **`@invariant`** states the domain law the function must never break.
- **`@blast-radius`** declares the physical boundary of the function (`pure`, `zero-network`, `no-fs`, `read-only`, `no-shell`).
- **`@golden-test`** gives the future human auditor an immediate input $\rightarrow$ output oracle on the wall.

## 2. The Blast-Radius Cage Enforcer

Unlike a passive doc generator, `forensic-contracts scan` parses each `@forensic-contract` block, extracts the function body immediately below it, strips comments, and checks the code against the declared `@blast-radius`:

- If `@blast-radius` declares `zero-network` or `pure`, any call to `fetch`, `axios`, `http.request`, `requests.get`, or `WebSocket` inside the function body triggers **`FORENSIC-CAGE-NETWORK` (`CRITICAL_BLOCKER`, exit code `2`)**.
- If `@blast-radius` declares `read-only` or `no-fs`, any filesystem mutation (`writeFileSync`, `appendFile`, `rmSync`, `unlink`) triggers **`FORENSIC-CAGE-FS-WRITE`**.
- If `@blast-radius` declares `no-shell` or `pure`, any process spawn (`exec`, `spawn`, `os.system`, `subprocess.run`) triggers **`FORENSIC-CAGE-SHELL`**.

## 3. Literal `sourcePin` Verification: Never Sign a Paraphrase

When AI agents summarize legal statutes, financial contracts, or technical specifications, their default failure mode is **plausible paraphrase**—changing a word that subtly flips liability or protocol behavior.

`forensic-contracts source-pin` implements the **Literal `sourcePin` Rule** (originated in `jfranco-apices`):

> **The LLM only locates the exact words; deterministic code verifies the quote character-by-character with `indexOf()` / `includes()` against the source file. A paraphrase goes `🔴 RED` (`RED_PARAPHRASE`, exit code `2`).**
