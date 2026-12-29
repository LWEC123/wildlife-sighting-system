# Automated tests

| What | How to run | Needs |
|---|---|---|
| Offline tests (`functions/test/*.test.js`, `*.test.mjs`) | `cd functions && npm ci && npm test` | nothing else |
| Browser, emulator and access-rules checks (`functions/test/*-check.js`, `*.mjs`) | `node functions/test/run-checks.js` | Java 21, Playwright; downloads the emulators the first time |
| Website snippet | `php wordpress/test/token-test.php` | PHP |
| PDF to Word program (`pdf/`) | `node functions/test/pdf-word-check.js` | Playwright |

`run-checks.js` makes its own copy of the portal wired to the emulators, starts fresh emulators for every
check and never touches the live portal. Names pick single checks: `node functions/test/run-checks.js gap-ui repc-ui`.

These scripts work on the LIVE portal and are not tests to run routinely: `live-check.js`, `record-decision.js`,
`rerun-skipped.js`, `results.js`, `whatsapp-test.js`.

## Weekly check for unreliable tests

An unreliable test passes and fails on the same code. To look for them, repeat everything:

    cd functions && TIMES=5 npm test && cd ..
    node functions/test/run-checks.js --times 5

`UNRELIABLE` = passed only some of the time. `FAILS` = failed every time: the portal changed and the test did not, or
the portal has a bug. Logs and screenshots are in `/tmp/lwec-check-out/<check>-<run>/`.

Find the cause before changing anything. Do not skip a test, add a retry or lengthen a wait to make it pass.

## Writing a test that stays reliable

- Wait for the thing itself (`waitForSelector`, `waitForFunction`, a loop on the database record), not for a number of seconds.
- Use `assert`. A script that only prints passes whatever happens.
- Do not swallow a failed click with `.catch(() => {})`.
- Make test data relative to now, and do not depend on the time zone, the weekday or files outside the repository.
- When a wording or rule on the portal changes, search `functions/test/` for the old wording. A "must not show" check on
  old wording always passes.
