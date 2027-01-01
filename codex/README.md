# Codex Project Workspace

Shared working record for Universal_database: Prashant (owner/reviewer) and Codex (execution and verification). Maintain project-relevant decisions here, not private chat transcripts or sensitive information. This repository is public.

## Structure
- [audit/MASTER_REPORT.md](audit/MASTER_REPORT.md): single review entry point and evidence index.
- [audit/01_REPOSITORY_MAP.md](audit/01_REPOSITORY_MAP.md): measured baseline inventory.
- [features/FEATURE_MATRIX.md](features/FEATURE_MATRIX.md): discussed features, approvals, implementation and test status.

Add files or subfolders only when agreed scope requires them. Keep each audit topic and each substantial feature in its own file when justified. No speculative placeholder reports.

## Working agreement
1. Codex performs the work directly; the owner is not required to run prompts in another agent.
2. Discuss scope, record the decision, audit source evidence, and update the master report for review.
3. Owner reviews the consolidated report and explicitly approves each implementation batch. No feature code changes based on unapproved proposals.
4. Implement only approved feature IDs; preserve existing functionality, license notices, and test evidence. Mark unverified claims honestly.
5. Update the feature register and master report after every meaningful change. Do not label a feature done without evidence.
6. Keep main and upstream DBX unchanged during review; use the owner's work branch. Merge only after explicit owner approval.
7. Never record passwords, tokens, connection strings, personal data or verbatim private conversations in this public repository.

## Initial decision record
| ID | Decision | State |
|---|---|---|
| D-001 | Codex performs audits and development; owner reviews and approves | Agreed |
| D-002 | Organize the project collaboration in codex/audit and codex/features | Agreed |
| D-003 | Inventory DBX before deciding what to add | Agreed |
| D-004 | Use an isolated review branch initially, preserve main and upstream | Recorded safeguard; owner controls merge |

Initial workspace creation does not approve any new product feature or source-code modification.
