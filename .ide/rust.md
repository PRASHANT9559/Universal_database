# Targeted Rust Verification on CNB

Run from the DBX repository root. For Linux development environments only. Release and GitHub CI workflows continue using their own commands.

## Select tests

```bash
# Check the baseline and disk space. Do not switch branches or clear caches in shared directories.
git status -sb
git rev-parse HEAD
df -h /workspace/target
du -sh /workspace/target

# Preview worktree changes. For an already committed PR, use --base with a verified merge-base SHA.
python3 .ide/rust.py test --dry-run
python3 .ide/rust.py test --base "$(git merge-base HEAD github/main)" --dry-run

# If the test location is known, select the binary first, then filter individual cases if needed.
python3 .ide/rust.py test -p dbx-core --test connection_url_compatibility
python3 .ide/rust.py test -p dbx-core --lib --filter database_export
python3 .ide/rust.py test -p dbx-web --bin dbx-web --filter table_export
python3 .ide/rust.py check -p dbx-sql --downstream --dry-run
```

- Remove `--dry-run` to build. Without `-p`, compare the specified baseline or HEAD with the current worktree, including staged and untracked files. Automatically narrow to integration test binaries only when every change in a package directly maps to existing integration test entry points. Keep package-wide scope when changing source or shared test modules, or deleting tests. Stop on unassigned files, empty changes or whole-workspace selection and review the scope manually.
- Fast feedback for the current package does not replace regression verification. For public API changes, review the local-path reverse dependency closure shown by `check --downstream`, then verify affected consumers. Generated code, cross-language entry points, specific features, documentation tests and real database scenarios require separate selection. Pay particular attention to identically named targets across packages, filter terms and ignored cases. Treat zero matches as a failure.
- Regular tests use the lockfile and the repository's fast feature set. Add `sqlite-bundled` only when the specified package declares this feature. For non-default capabilities, explicitly use the repository's original Cargo commands. There is no need to run check separately before every nextest invocation.

## Reuse and concurrency

Prefer an explicit `CARGO_TARGET_DIR`, then the mounted `/workspace/target`, and finally Cargo's own configuration. Keep the toolchain, features, flags and source paths stable. Share artifacts only within the same trust boundary. Isolate the environment and credentials for external, untrusted code.

Keep an independent source directory for each task. In each checkout's Git metadata directory, the script places a pass-through symlink to /usr/bin/env and uses Cargo's RUSTC_WORKSPACE_WRAPPER path to distinguish workspace artifacts from different checkouts. Workspace members rebuild on first use while third-party dependencies can still be reused. Do not run Cargo directly from different checkouts into the same target directory.

Within one CNB instance, tasks using this script and the same target directory are serialized by a mutex. The lock covers test execution to prevent the next task from overwriting binaries. `--wait 900` limits queue time in seconds. Different targets do not block each other, avoiding concurrent duplicate builds of the same dependencies. Native Cargo invocations do not acquire the script lock. Do not share writable target directories across instances.

`--diagnose` prints Cargo fingerprint invalidation information and generates a target/cargo-timings report. Compare build and execution time, actual target count, cache hits, queue time and disk usage. Perform cold-build experiments only in a dedicated temporary target directory.

## Optional optimizations

- Keep Cargo incremental compilation, debug line information and the default linker by default. `--mold` wraps the new link operation with mold as in CI, without invalidating existing artifacts. `--no-debug` disables debug information for this invocation. Switching flags or profiles creates other artifacts, so avoid repeated switching. Use the default configuration for debugging, backtraces and final regression checks.
- `--cache disk` uses preinstalled sccache and the node cache volume, with a default limit of 8 GB. The node volume is best-effort reuse. If the existing target is a cache hit, no separate cache service is needed.
- If the cache or linker fails, remove the corresponding option, preserve failure evidence, and retry. Do not ignore test failures.

Run `python3 .ide/test_rust.py` to check target selection and scheduling logic.

## How to retest

On the same commit and the same idle CNB instance, use independent temporary target directories and first measure the original command, then the script. Use new directories for separate cold runs and keep prerequisites identical. For warm runs, repeat each three times and take the median total command duration.

```bash
case_name=postgres_url_normalizes_timezone_param_into_options
time cargo nextest run --locked -p dbx-core --no-default-features --features sqlite-bundled "$case_name"
time python3 .ide/rust.py test -p dbx-core --test connection_url_compatibility --filter "$case_name"
```

Confirm that both PASS results refer to the same test case. To compare new linking, modify the test input in an independent checkout and alternate between the default command and `--mold`; use `readelf -p .comment` to confirm the actual linker. To compare caching, preserve the sccache directory and use an empty test target without clearing shared volumes.

To verify isolation, let two independent checkouts share a dedicated test target. In the second checkout, rename the `index_owner` test function in `dbx-types`, then alternate twice between the two checkouts using their respective function names as filters. Both should continue matching their own tests, and neither should rebuild in the second round. Finally, verify that a nonexistent test name returns a nonzero status.
