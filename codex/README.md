# Codex Project Workspace

Yeh Prashant (owner/reviewer) aur Codex (execution/verification) ka project record hai. Sabhi Codex documents Roman Hinglish mein likhenge; source paths, identifiers aur technology names original form mein rahenge.

## Structure
- [Master audit report](audit/MASTER_REPORT.md): ek consolidated review entry.
- [Audit folder](audit/): source evidence aur topic reports.
- [Feature matrix](features/FEATURE_MATRIX.md): proposed/approved/implemented/verified ka record.

## Hamare agreed rules
1. Codex khud work karega; owner ko kisi aur AI ko prompt dena nahi padega.
2. Pehle scope/discussion aur evidence, phir owner review/explicit approval, phir implementation.
3. Har relevant technical decision isi folder mein record hoga; agreed topic ke liye hi nayi file/folder.
4. Code/source evidence, actual test result aur unverified claims alag rakho. Fake completion nahi.
5. Feature work ke baad acceptance criteria, source paths aur tests update karo.
6. Main aur upstream DBX unchanged rakho jab tak owner merge approve nahi karta.
7. Repo public hai; passwords, credentials, personal data ya private chat transcripts store nahi karne.

## Decisions
| ID | Decision |
|---|---|
| D-001 | Codex work karega aur Prashant review/approval denge. |
| D-002 | codex/audit aur codex/features fixed structure. |
| D-003 | Existing source ki capability discovery pehle. |
| D-004 | Isolated codex/workspace branch se review. |
| D-005 | Sabhi Codex documentation Roman Hinglish. |
| D-006 | Nine additional audit reports approved, application code implementation nahi. |
| D-007 | Extra deletions stop; owner ne Phase 01 English normalization approve ki. Source/docs English, codex Hinglish; intentional localization aur test fixtures preserve. |
| D-008 | Language work local LLM/PC par defer; full build/runtime/performance testing owner PC par. Online priority useful feature additions and existing DBX capabilities reuse, with static verification. |
| D-009 | Owner ne discussed F-001–F-008 ke implementation ko ek hi baar approve kiya. Repeat approvals nahi. Main update allowed jab verified safe; insufficient build proof ho to review branch retain. |
| D-010 | Owner ne main par code updates aur chaar [installation options](../deploy/INSTALL.md) approve kiye. Aage se main ko base aur publish target rakho. Purani codex/workspace branch se main overwrite mat karna. |
