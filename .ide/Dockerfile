# CNB cloud-native development environment for the vscode event in the root .cnb.yml.
# Inherit cnbcool/default-dev-env and retain CNB integrations such as WebIDE, SSH, Node.js and Docker CLI.
FROM cnbcool/default-dev-env:latest

ENV DEBIAN_FRONTEND=noninteractive

# DBX Linux Tauri build dependencies; keep synchronized with README.md and
# .github/scripts/ci-install-system-deps.py (release group).
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        cmake \
        ninja-build \
        pkg-config \
        libwebkit2gtk-4.1-dev \
        libgtk-3-dev \
        libappindicator3-dev \
        libayatana-appindicator3-dev \
        librsvg2-dev \
        libssl-dev \
        libsecret-1-dev \
        libdbus-1-dev \
        libxdo-dev \
        libfontconfig1-dev \
        patchelf \
        xdg-utils \
        mold \
        lld \
        zstd \
        gh \
    && rm -rf /var/lib/apt/lists/*

# Match the Rust version in release workflows (README requires only >= 1.88); install fmt and clippy as well.
ENV RUSTUP_HOME=/usr/local/rustup \
    CARGO_HOME=/usr/local/cargo \
    PATH=/usr/local/cargo/bin:$PATH
ARG RUST_VERSION=1.97.1
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
    | sh -s -- -y --no-modify-path --profile minimal --default-toolchain "${RUST_VERSION}" \
    && rustup component add rustfmt clippy rust-analyzer --toolchain "${RUST_VERSION}" \
    && rustc --version && cargo --version && rustfmt --version && cargo clippy --version

# Non-login SSH sessions do not inherit image ENV variables (RUSTUP_HOME / CARGO_HOME).
# Link to rustup's default ~/.rustup and ~/.cargo and put shims on PATH,
# so both WebIDE and Remote-SSH clients can use cargo/rustc directly.
RUN rm -rf /root/.cargo /root/.rustup \
    && ln -s /usr/local/rustup /root/.rustup \
    && ln -s /usr/local/cargo /root/.cargo \
    && ln -sf /usr/local/cargo/bin/* /usr/local/bin/ \
    && env -u RUSTUP_HOME -u CARGO_HOME -u CARGO_TERM_COLOR PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin cargo --version \
    && env -u RUSTUP_HOME -u CARGO_HOME -u CARGO_TERM_COLOR PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin rustc --version

# package.json pins packageManager to pnpm@10.34.7.
ARG PNPM_VERSION=10.34.7
RUN npm install -g "pnpm@${PNPM_VERSION}" \
    && node --version && pnpm --version

ARG NEXTEST_VERSION=0.9.137
RUN set -eux; \
    arch="$(dpkg --print-architecture)"; \
    case "$arch" in amd64) nextest_arch=x86_64-unknown-linux-gnu ;; arm64) nextest_arch=aarch64-unknown-linux-gnu ;; *) echo "unsupported arch: $arch"; exit 1 ;; esac; \
    curl -fsSL "https://github.com/nextest-rs/nextest/releases/download/cargo-nextest-${NEXTEST_VERSION}/cargo-nextest-${NEXTEST_VERSION}-${nextest_arch}.tar.gz" \
      | tar -xz -C /usr/local/cargo/bin; \
    ln -sf /usr/local/cargo/bin/cargo-nextest /usr/local/bin/cargo-nextest; \
    cargo nextest --version \
    && gh --version | head -1

# The Rust runner opts in per command. Keep incremental compilation enabled.
ARG SCCACHE_VERSION=0.22.0
RUN set -eu; \
    case "$(dpkg --print-architecture)" in \
        amd64) arch=x86_64; sha=4b3f16ecc0fb2062961848ec79443fe1a925be80b9d1f9a6985a4fbd839e357c ;; \
        arm64) arch=aarch64; sha=cacd62d3ca19167f6ab9a0aeb571bef7b1da368ef008817f3f40074ffa5aceb0 ;; \
        *) exit 1 ;; \
    esac; \
    package="sccache-v${SCCACHE_VERSION}-${arch}-unknown-linux-musl"; \
    file="$(mktemp)"; \
    curl -fsSL --retry 3 --max-time 120 "https://github.com/mozilla/sccache/releases/download/v${SCCACHE_VERSION}/${package}.tar.gz" -o "$file"; \
    echo "$sha  $file" | sha256sum -c -; \
    tar xzf "$file" --strip-components=1 -C /usr/local/bin "$package/sccache"; \
    rm -f "$file"; \
    sccache --version && mold --version && python3 --version

# vue-tsc needs a Node heap above 4 GB (CI also sets --max-old-space-size=8192).
# sshd sessions do not inherit image ENV, so also write it to the global zsh startup file.
RUN printf '%s\n' 'export NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--max-old-space-size=8192"' >> /etc/zsh/zshenv
