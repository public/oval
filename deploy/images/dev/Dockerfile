# oval/dev: the image coordinators, developers and reviewers run. Copied from wicket's
# images/wicket-dev/Dockerfile at 7b53f8109ef0 (git-lfs pinned to the version Debian bookworm still has); built
# on top of images/agent by scripts/build-image.sh, which is the only way to build it. Adds:
#
# - Rust as rust-toolchain.toml names it (1.99.1, minimal, clippy and rustfmt), with the
#   x86_64-unknown-linux-musl target the release build makes, and gcc and musl-tools to link;
# - cargo-nextest, the static release build, checked against its sha256;
# - mf (microforge's CLI), as microforge's CI built and published it, and bd (Beads) from its
#   upstream release, each checked against its sha256;
# - Debian's git-lfs, pinned by version like the tools above, installed system-wide with
#   `git lfs install --system --skip-repo`, so an agent can work with a repository's Git LFS files
#   (wk-r7ktd).
#
# Build it with ci/dev-image.sh, which fetches mf into the build context (mf's packages need a
# token, which this build never sees) and passes BASE. Nothing secret is baked in.
#
# BASE is the agent image, by digest where there is one (wicket/claude-code@sha256:…); a plain
# `docker build` must pass it.
ARG BASE

# The toolchain, copied from the same pinned Rust image the agent image builds its forwarder on.
# Its rustup has 1.99.1 as the default toolchain, which is the channel rust-toolchain.toml names, so
# cargo in a wicket checkout uses it as it is and never downloads another.
FROM rust:1.99.1-slim-bookworm@sha256:f2c004e3d2d8b547e8cf7ffbc29205385f4e71d23e53e4e383065db5e9f822cd AS rust
RUN rustup component add clippy rustfmt \
 && rustup target add x86_64-unknown-linux-musl \
 && rm -rf /usr/local/rustup/downloads /usr/local/rustup/tmp \
 && rustc --version && cargo clippy --version && cargo fmt --version

# The tools, each checked against the sha256 recorded here before it's unpacked. A new version
# changes its hash with it; the build fails on any mismatch.
#
# - cargo-nextest: https://github.com/nextest-rs/nextest/releases, the -x86_64-unknown-linux-musl
#   tarball's .sha256 (the same as microforge's CI image builds with --locked).
# - bd: https://github.com/gastownhall/beads/releases, the linux_amd64 line of checksums.txt. Version
#   1.4.0, whose `bd connect` makes bd a client of a `bd serve` over HTTP, so an agent's box reaches
#   Beads through a link and holds no database password (wk-6ynry.11).
# - mf: version <commit> of microforge's package mf-main, a glibc build made by microforge's CI on
#   this same agent image's Debian (`mf package show -R microforge mf-main <commit>`).
FROM ${BASE} AS tools
ARG NEXTEST_VERSION=0.9.152
ARG NEXTEST_SHA256=521c5f790ed07ee69d0a88403d9d86a8c8ab27977f12fc73f22aa4e7e14a0f71
ARG BD_VERSION=1.4.0
ARG BD_SHA256=aa15ed0645ad56ccccfb152d636c88877a3b8715c5c0c4a517da72dab0b81c5d
ARG MF_VERSION=ea51a54e48e4cf938b0af9e9aaf4189e2867d6b8
ARG MF_SHA256=1002d6305a2ccb7e56fecfd36a704025d631c0d5307b89fcf0eb8e7805d367e9
COPY mf /dl/mf
RUN set -eu; \
    case "$(dpkg --print-architecture)" in amd64) ;; *) echo "wicket-dev is amd64 only" >&2; exit 1 ;; esac; \
    cd /dl; \
    get() { curl -fsSL --proto '=https' -o "$1" "$2"; }; \
    get nextest.tgz "https://github.com/nextest-rs/nextest/releases/download/cargo-nextest-${NEXTEST_VERSION}/cargo-nextest-${NEXTEST_VERSION}-x86_64-unknown-linux-musl.tar.gz"; \
    get bd.tgz "https://github.com/gastownhall/beads/releases/download/v${BD_VERSION}/beads_${BD_VERSION}_linux_amd64.tar.gz"; \
    printf '%s  %s\n' "$NEXTEST_SHA256" nextest.tgz "$BD_SHA256" bd.tgz "$MF_SHA256" mf | sha256sum -c --quiet; \
    mkdir -p /opt/tools/bin; \
    tar -xzf nextest.tgz -C /opt/tools/bin --no-same-owner cargo-nextest; \
    tar -xzf bd.tgz -C /opt/tools/bin --no-same-owner bd; \
    install -m 0755 mf /opt/tools/bin/mf; \
    chmod 0755 /opt/tools/bin/*; \
    rm -rf /dl

FROM ${BASE}
# Debian's git-lfs, pinned to the version bookworm ships, like the image's other tools (wk-r7ktd).
# `git lfs install --system` writes its filters into /etc/gitconfig, so every clone in a box has
# them, whatever the box's user, without running `git lfs install` itself. `--skip-repo` because the
# build's working directory is no repository: the filters are the system-wide part, and a box's own
# clones get the hooks from a `git lfs` that runs there. The final check fails the build if the pin
# or the system install didn't take.
ARG GIT_LFS_VERSION=3.3.0-1+deb12u2
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      gcc libc6-dev musl-tools git-lfs="${GIT_LFS_VERSION}" \
 && git lfs install --system --skip-repo \
 && rm -rf /var/lib/apt/lists/*
# A browser, so developers and reviewers of web pages run their browser tests and take pictures
# themselves (Alex, 26 Dec 2026). Playwright downloads none: it looks only in its own folder, under a
# revision its version names, so this Chromium is linked there. It starts it with --no-sandbox, as
# the box is the sandbox. A project that pins another Playwright passes executablePath: CHROME_PATH.
ARG PLAYWRIGHT_VERSION=1.63.0
ENV CHROME_PATH=/usr/bin/chromium PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium PUPPETEER_SKIP_DOWNLOAD=1
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends chromium fonts-liberation \
 && rm -rf /var/lib/apt/lists/* \
 && npm install -g --ignore-scripts --no-audit --no-fund "playwright@${PLAYWRIGHT_VERSION}" \
 && rev=$(node -p 'const b=require(require("child_process").execSync("find $(npm root -g)/playwright -name browsers.json").toString().trim().split("\n")[0]).browsers; b.find(x=>x.name==="chromium").revision+" "+b.find(x=>x.name==="chromium-headless-shell").revision') \
 && set -- $rev && mkdir -p "/opt/ms-playwright/chromium-$1/chrome-linux64" "/opt/ms-playwright/chromium_headless_shell-$2/chrome-headless-shell-linux64" \
 && ln -s /usr/bin/chromium "/opt/ms-playwright/chromium-$1/chrome-linux64/chrome" \
 && ln -s /usr/bin/chromium "/opt/ms-playwright/chromium_headless_shell-$2/chrome-headless-shell-linux64/chrome-headless-shell" \
 && chromium --version
COPY --from=rust /usr/local/rustup /usr/local/rustup
COPY --from=rust /usr/local/cargo/bin /usr/local/cargo/bin
COPY --from=tools /opt/tools/bin/ /usr/local/bin/
# `artifact`: pages and pictures onto the artifact server (programs/artifacts), and their comments.
COPY artifact /usr/local/bin/artifact
# `inbox`: questions to the operator (programs/inbox).
COPY inbox /usr/local/bin/inbox
# The installation's own CAs, if ci/dev-image.sh was given any (--ca): trusted system-wide.
COPY ca/ /usr/local/share/ca-certificates/
RUN update-ca-certificates >/dev/null
# CARGO_HOME is left to default ($HOME/.cargo): the crates a box fetches go in its own home, or where
# its manifest says (CARGO_HOME=/workspace/.cargo), never into the image's read-only toolchain.
# bd sends no usage metrics (BD_DISABLE_METRICS: bd's own switch; DO_NOT_TRACK for the rest).
ENV RUSTUP_HOME=/usr/local/rustup \
    PATH=/usr/local/cargo/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin \
    DO_NOT_TRACK=1 \
    BD_DISABLE_METRICS=1
RUN rustc --version && cargo clippy --version && cargo fmt --version && cargo nextest --version \
 && rustup target list --installed | grep -qx x86_64-unknown-linux-musl \
 && musl-gcc --version >/dev/null && bd version && mf --version \
 && git lfs version | grep -q "^git-lfs/${GIT_LFS_VERSION%%-*}" \
 && [ "$(git config --system filter.lfs.process)" = "git-lfs filter-process" ]
