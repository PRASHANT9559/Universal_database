# 02 — Technology, dependencies aur localization

**Baseline commit:** `3b25d754a6f88e65465ec4d2c64c0fccdbfa579b`

**Status:** Static source evidence; runtime verification pending. Sabhi explanations Roman Hinglish mein hain.

Existing stack ko preserve karo; English already available hai, Chinese ko blindly delete nahi karna.

## Source-level evidence
Har row mein relevant source/declaration mile hain. Ye feature ki full implementation ya pass result ka proof nahi. Exact source pinned commit par clickable hai.

| ID | Capability / signal | Source evidence | Kya mila / limitation |
|---|---|---|---|
| 02-01 | Rust workspace | [Cargo.toml#L3](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/Cargo.toml#L3) | 26 members declared hain; Rust orchestration ko reuse karo. |
| 02-02 | Vue frontend | [package.json#L129](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json#L129) | Vue 3 dependency declared hai. |
| 02-03 | Tauri desktop | [package.json#L83](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json#L83) | Native desktop shell dependency hai. |
| 02-04 | SQL editor | [package.json#L65](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json#L65) | SQL syntax/editor dependency declared. |
| 02-05 | Build tools | [package.json#L168](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json#L168) | pnpm requirement; Vite aur TypeScript scripts manifest mein hain. |
| 02-06 | Language registry | [apps/desktop/src/i18n/index.ts#L7](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/i18n/index.ts#L7) | 15 registered locale codes, Hindi list mein nahi. |
| 02-07 | English default | [apps/desktop/src/i18n/index.ts#L21](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/i18n/index.ts#L21) | English default hai; saved/system language override behavior test karna. |
| 02-08 | Language switching | [apps/desktop/src/i18n/index.ts#L141](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/i18n/index.ts#L141) | Language setting handler hai. |
| 02-09 | License | [LICENSE#L1](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/LICENSE#L1) | Apache license text available; third-party dependencies separately audit karni hain. |
| 02-10 | Notice | [NOTICE#L25](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/NOTICE#L25) | Attribution notices present; redistribution compliance abhi unverified. |

## Next verification checklist
- [ ] en/zh-CN/zh-TW locale key parity, missing messages, placeholders, hard-coded Chinese text aur errors ka scan karo.
- [ ] First launch English ya system locale: owner se decision, existing translation files preserve.
- [ ] Third-party licenses, vendored patches, pinned Git dependencies aur supply-chain audit.
- [ ] Kali Linux build, Windows/macOS packaging, size/RAM ka actual benchmark.

## Review gate
Existing source ko modify nahi kiya. Unverified coverage ko complete nahi bolna. Owner review ke baad approved implementation scope aur tests record honge.
