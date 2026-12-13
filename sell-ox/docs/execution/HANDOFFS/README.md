# Sell-Ox — Work Package Handoff Protocol & Template

Every implementing subagent completing a Work Package (`P<phase>-<AREA>-<NN>`) **must** write a handoff report at:

```text
docs/execution/HANDOFFS/<WP-ID>.md
```

(for example: `docs/execution/HANDOFFS/P0-CNTR-01.md`) before reporting completion back to the Lead / Architect Agent.

---

## 1. Non-Negotiable Handoff Rules

1. **Strict File-Ownership Discipline:**
   - Only create, modify, or delete files listed in your WP's **`Exact Files/Folders Owned`** in [15_WORK_BREAKDOWN.md](../../15_WORK_BREAKDOWN.md).
   - Run `git status` and `git diff --name-only` and paste the exact output in the handoff file. If you needed to touch an unowned file, stop and escalate to the Architect Agent in [DECISIONS.md](../DECISIONS.md) instead of silently editing across WP boundaries.
2. **Verbatim Verification Output (Zero Fabricated Claims):**
   - Run your WP's exact **Verification Command** *after* your final edit.
   - Paste the **verbatim** stdout/stderr summary and exit code into your handoff report. Never extrapolate unrun checks, relax failing assertions, or skip security/privacy tests (`12 §2`).
   - If blocked by missing environment/toolchain dependencies, mark `Status: BLOCKED` in your handoff report and explain the exact missing dependency.
3. **Boundary & Privacy Invariants:**
   - **TypeScript:** Confirm zero forbidden cross-layer imports (`02 §3`) via `pnpm turbo lint typecheck` where applicable.
   - **Flutter:** Confirm zero forbidden layer imports (`07 §2.1`) via `flutter analyze` and no hardcoded English-only strings or fixed-height text boxes (`06 §8`).
   - **Privacy & Security:** Confirm zero private `Listing.location`, `phoneE164`, `email`, or token secrets leak in DTOs, logs, or tests.
4. **Do Not Edit `STATUS.md` Directly:**
   - Coding subagents write `docs/execution/HANDOFFS/<WP-ID>.md` only. The Lead / Architect Agent verifies the handoff and updates [../STATUS.md](../STATUS.md).

---

## 2. Canonical `<WP-ID>.md` Template

Copy the template below verbatim when creating `docs/execution/HANDOFFS/<WP-ID>.md`:

````markdown
# Handoff Report — <WP-ID>: <WP Title>

- **WP ID:** `<WP-ID>`
- **Wave:** `W<k>`
- **Agent Role:** `<Role>`
- **Status:** `READY_FOR_REVIEW` | `BLOCKED`
- **Started (UTC):** `YYYY-MM-DDTHH:MM:SSZ`
- **Completed (UTC):** `YYYY-MM-DDTHH:MM:SSZ`

---

## 1. Summary of Changes Made

- Concise bullet list of implemented modules, schemas, endpoints, widgets, or tests.
- Explicit mapping to Spec References (`00 §...`, `01 US-...`, etc.).

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `<path-1>`
- `<path-2>`

**Actual `git status --short` / `git diff --name-only` Output:**
```text
<paste exact verbatim git status / diff output here>
```
- **Out-of-Scope Files Modified:** `None` *(or explain escalation if any)*

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
<exact command(s) from 15_WORK_BREAKDOWN.md>
```

**Exit Code:** `0`

**Verbatim Output:**
```text
<paste exact terminal output, test counts, coverage summary, or analyzer result here>
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added:** Exact symbol names, routes, queues, or provider names downstream WPs should import.
- **Open Assumptions or Deferred Edge Cases:** Any assumptions made or edge cases left for Phase 2/3.
- **Contract Change Escalations (if any):** Reference `DEC-*` / `PCC-*` if a gap was found against `00_FOUNDATION_DECISIONS.md`.

## 5. Pre-Handoff Checklist

- [ ] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [ ] Zero unowned files modified.
- [ ] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [ ] Zero forbidden cross-layer imports (`02 §3` / `07 §2.1`) and zero leaked PII/secrets/private coordinates.
- [ ] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` guidelines respected (for UI/copy WPs).
````
