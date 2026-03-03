# Milestone M1 Contract

## Scope In
- Define a single non-interactive smoke verification command for the repo.
- Verify the app URL responds over local dev server.
- Verify automated tests pass.
- Document the smoke command in `README.md`.

## Scope Out
- No UI redesign or feature additions.
- No production deployment configuration.
- No performance tuning beyond smoke-level checks.

## Binary Acceptance Criteria
1. `package.json` contains a `smoke` script.
2. `npm run smoke` exits with code `0`.
3. `npm run smoke` includes both:
   - URL probe for `http://localhost:4173/app/`
   - test execution via Node test runner
4. `README.md` documents `npm run smoke` under development workflow.

## Verification Commands (exact)
```bash
npm run smoke
```
