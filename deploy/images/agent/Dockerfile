# oval agent image: Claude Code and pi, plus the tools a coding agent expects, and the in-box
# forwarder. Nothing secret is ever baked in or mounted: the box gets placeholders and routes only.
#
# Build it with `wicket image --dir images/agent`: it assembles the build context from this directory plus the
# wicket-fwd crate's source (under wicket-fwd/), which a plain `docker build` of this directory lacks.

# The in-box forwarder (crates/wicket-fwd): std only, so it builds offline. Statically linked, so it
# runs whatever the final image's C library is. It resolves no names, so static glibc's NSS caveat
# doesn't apply.
#
# Base images are pinned by digest (#720): a tag can be pushed again, a digest can't. The tag before
# the digest says which release it is; Docker uses only the digest. Renovate proposes new digests.
FROM rust:1.99.1-slim-bookworm@sha256:f2c004e3d2d8b547e8cf7ffbc29205385f4e71d23e53e4e383065db5e9f822cd AS fwd
COPY wicket-fwd /src/wicket-fwd
WORKDIR /src/wicket-fwd
RUN RUSTFLAGS="-C target-feature=+crt-static -C strip=symbols" \
      cargo build --release --target "$(rustc -vV | sed -n 's/^host: //p')" \
 && cp target/*/release/wicket-fwd /wicket-fwd \
 && /wicket-fwd --help >/dev/null

# The box's sftp-server (wicket's crates/wicket-sftp), for an SSH client's scp, sftp and uploads
# through wicket's exec streams: static, as the forwarder. It has dependencies (russh-sftp),
# fetched here as its lockfile names them.
COPY wicket-sftp /src/wicket-sftp
WORKDIR /src/wicket-sftp
RUN RUSTFLAGS="-C target-feature=+crt-static -C strip=symbols" \
      cargo build --release --locked --target "$(rustc -vV | sed -n 's/^host: //p')" \
 && cp target/*/release/wicket-sftp-server /wicket-sftp-server \
 && printf '\0\0\0\5\1\0\0\0\3' | /wicket-sftp-server | head -c 9 | tail -c 5 | od -An -tx1 | grep -qx ' 02 00 00 00 03'

# Node's Active LTS line (#732): 26, LTS from 2026-10-28, maintained to 2029-04-30.
FROM node:26.13.1-bookworm-slim@sha256:5df79989ed685e09f0a98019db4cebfb22fb9df1a53c0161664a011f7ff6b0f1

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      ca-certificates git curl jq ripgrep less procps python3 iproute2 \
 && rm -rf /var/lib/apt/lists/*

# Claude Code, from tarballs checked against the registry's sha512 integrity recorded here, with no
# package's install script run (#721). Its npm package is a wrapper whose postinstall script copies
# the native binary from a per-platform package over a stub. This unpacks the checked wrapper where
# `npm install -g` puts it, puts the checked platform tarball's binary in the stub's place (that
# script's one job), and links `claude` as npm would. npm itself isn't used: a global install fetches
# the platform package from the registry, unchecked, even with --omit=optional. A new version changes
# all three hashes (`npm view @anthropic-ai/claude-code@<v> dist.integrity`, and the same for
# @anthropic-ai/claude-code-linux-x64 and -linux-arm64); the build fails on any mismatch.
ARG CLAUDE_CODE_VERSION=2.1.319
ARG CLAUDE_CODE_SHA512=sha512-XoyAxGXBmNsb9ahz0xLAtyz/I6b1j+4lyLpucyTQIq4FcKUxrMDM2AzA2sHipHoN1DdMJINQQrLZxRZRq7FqBA==
ARG CLAUDE_CODE_LINUX_X64_SHA512=sha512-FO4Sd23BO1VCQPiJe5vG3bNnmV5+YiTau7o1lqK3Fr5VlE4TLdKiyYpwQRwEXO91kE2l12Ep2i7J19T8Md2oOQ==
ARG CLAUDE_CODE_LINUX_ARM64_SHA512=sha512-PlyxaZTAuU0VF3P/ERF4+deMRjT57cr90SHCrYms3HTebr3eItEWJozw6zq9cs88tc8XoF9ESAIghKXfq9HACg==
RUN set -eu; \
    case "$(dpkg --print-architecture)" in \
      amd64) platform=linux-x64; sum=$CLAUDE_CODE_LINUX_X64_SHA512 ;; \
      arm64) platform=linux-arm64; sum=$CLAUDE_CODE_LINUX_ARM64_SHA512 ;; \
      *) echo "no Claude Code build for $(dpkg --print-architecture)" >&2; exit 1 ;; \
    esac; \
    dl=$(mktemp -d); \
    fetch() { \
      curl -fsSL --proto '=https' -o "$dl/$1.tgz" \
        "https://registry.npmjs.org/@anthropic-ai/$1/-/$1-${CLAUDE_CODE_VERSION}.tgz"; \
      echo "$(printf '%s' "${2#sha512-}" | base64 -d | od -An -v -tx1 | tr -d ' \n')  $dl/$1.tgz" \
        | sha512sum -c --quiet || { echo "$1-${CLAUDE_CODE_VERSION}.tgz: not the recorded sha512" >&2; exit 1; }; \
    }; \
    fetch claude-code "$CLAUDE_CODE_SHA512"; \
    fetch "claude-code-$platform" "$sum"; \
    pkg=$(npm root -g)/@anthropic-ai/claude-code; \
    mkdir -p "$pkg"; \
    tar -xzf "$dl/claude-code.tgz" -C "$pkg" --strip-components=1 --no-same-owner; \
    tar -xzf "$dl/claude-code-$platform.tgz" -C "$dl" --no-same-owner package/claude; \
    install -m 0755 "$dl/package/claude" "$pkg/bin/claude.exe"; \
    ln -s ../lib/node_modules/@anthropic-ai/claude-code/bin/claude.exe /usr/local/bin/claude; \
    rm -rf "$dl"; \
    claude --version

# pi, for `harness: pi` (wk-6ynry.77): the package pi 1.8 ships as, from the package-lock.json beside
# this file, which records every package's sha512 integrity (npm refuses a tarball that doesn't
# match), with no install script run (#721). The lock is exact: a new version changes package.json,
# the lock and the hashes with it. Its Node bundle runs on this image's Node; the adapter starts it
# at /usr/local/bin/pi. Beside it, for `acp.profile: pi-acp`: pi-acp (the ACP agent that drives
# `pi --mode rpc`) at /usr/local/bin/pi-acp, and pi-mcp-adapter, the pi extension wicket's config
# loads from /opt/pi/node_modules/pi-mcp-adapter to reach the gateway's tools. And the Claude Agent
# SDK, which wicket's pi extension for Claude models drives (wk-p37jn): its JavaScript only. Its
# engine is the `claude` installed above, checked and unmodified, and the per-platform packages
# carrying another copy of it are removed. Its peers aren't installed (--legacy-peer-deps): its
# sdk.mjs is a bundle that imports only Node's own modules. Its version is the one whose engine is
# CLAUDE_CODE_VERSION: the two are bumped together. /usr/local/bin/pi is pi-wrapper, which adds
# pi-background (background jobs that wake pi when they exit), pi-advisor-flow (the ask_advisor
# tool, with the advisor model advisor.json names), oval's extensions/compact.ts (the `compact` tool),
# @ravshansbox/pi-subagent (subagents, in the background too) and turns codemode on.
WORKDIR /opt/pi
COPY package.json package-lock.json .npmrc pi-wrapper advisor.json ./
COPY extensions ./extensions
RUN npm ci --ignore-scripts --legacy-peer-deps --no-audit --no-fund \
 && rm -rf /opt/pi/node_modules/@anthropic-ai/claude-agent-sdk-* \
 && install -m 0755 pi-wrapper /usr/local/bin/pi \
 && rm pi-wrapper \
 && ln -s /opt/pi/node_modules/.bin/pi-acp /usr/local/bin/pi-acp \
 && rm -rf /root/.npm \
 && pi --version \
 && chmod -R a+rX /opt/pi/extensions \
 && test -x /usr/local/bin/pi-acp \
 && test -f /opt/pi/node_modules/pi-mcp-adapter/index.ts \
 && test -f /opt/pi/node_modules/pi-background/extensions/background.ts \
 && test -f /opt/pi/node_modules/pi-advisor-flow/dist/index.js \
 && test -f /opt/pi/node_modules/@ravshansbox/pi-subagent/index.ts \
 && test -f /opt/pi/node_modules/@anthropic-ai/claude-agent-sdk/sdk.mjs
# pi-loop (kolt-mcb/pi-loop 0.4.1, MIT), which starts a coordinator's next turn; pi-wrapper loads it for coordinators
# only. From GitHub at a fixed commit, not npm, which has only an older version. It has no dependencies of its own.
ARG PI_LOOP_COMMIT=ef10308227fed281c7f0898da48a37afb08c5787
ARG PI_LOOP_SHA256=29c52aabb6f9ebe2915d4c7936ae18a8e7c4fdd8d3055ccc5d951c059aa69edf
RUN mkdir pi-loop \
 && curl -fsSL --proto '=https' "https://codeload.github.com/kolt-mcb/pi-loop/tar.gz/${PI_LOOP_COMMIT}" -o /tmp/pi-loop.tar.gz \
 && echo "${PI_LOOP_SHA256}  /tmp/pi-loop.tar.gz" | sha256sum -c --quiet \
 && tar xzf /tmp/pi-loop.tar.gz -C pi-loop --strip-components=1 --no-same-owner \
 && rm /tmp/pi-loop.tar.gz \
 && chmod -R a+rX pi-loop \
 && test -f pi-loop/loop.ts
# extensions/compact.ts loads, and pi still exports what it calls (a name that is gone loads as
# undefined, and would fail only when an agent compacts).
RUN echo '{"type":"get_state","id":"1"}' | BEADS_ACTOR=x-coordinator PI_OFFLINE=1 PI_CODING_AGENT_DIR=/tmp/pi timeout 60 pi --mode rpc --offline --no-session > /tmp/pi.out 2>&1; \
    rm -rf /tmp/pi; \
    grep -q '"success":true' /tmp/pi.out && ! grep 'Failed to load extension' /tmp/pi.out && rm /tmp/pi.out \
 && node --input-type=module -e 'import * as pi from "/opt/pi/node_modules/@earendil-works/pi-coding-agent/dist/index.js"; for (const n of ["buildSessionProjection", "estimateTokens", "generateSummaryWithUsage"]) if (typeof pi[n] !== "function") throw new Error("pi no longer exports " + n)'

# fp (footprint): plan, review and check advice for every role. From footprint's fp-main package on
# mf, built against this image's glibc; scripts/fetch-fp.sh downloads it here first, since the build
# can't reach mf. The version is pinned in mf (mf package pin fp-main <version>) so it doesn't
# expire. A new version changes both lines.
ARG FP_VERSION=25471c941042bfe757763d4fe6c1be4b51f3dbda
ARG FP_SHA256=ed7f1e40b1d03c6b8f4452a5440310d42008345e3ba9af5f0a22d1b79c24d902
COPY fp /usr/local/bin/fp
RUN echo "${FP_SHA256}  /usr/local/bin/fp" | sha256sum -c --quiet \
 && chmod 0755 /usr/local/bin/fp \
 && fp --version

# oval's role skills (coordinator, developer, reviewer, ops): read from here, since wicket writes the harnesses'
# own config directories (Claude Code's skills, PI_CODING_AGENT_DIR) at each start. A role's task
# names its skill's path.
# scripts/build-image.sh copies them here from the repository's skills/ first.
COPY skills /opt/oval/skills
RUN chmod -R a+rX /opt/oval

COPY --from=fwd /wicket-fwd /usr/local/bin/wicket-fwd
COPY --from=fwd /wicket-sftp-server /usr/local/bin/wicket-sftp-server
COPY wicket-entry /usr/local/bin/wicket-entry
RUN chmod 0755 /usr/local/bin/wicket-entry /usr/local/bin/wicket-fwd /usr/local/bin/wicket-sftp-server
# What this wicket-entry does that older ones don't, space-separated, for the node to read when it
# starts a box (wk-6ynry.23). An image built on this one inherits it with the entry; one built on an
# older agent image lacks it. `tcp-ports`: a listener on each of the zone's raw TCP ports
# (WICKET_TCP_PORTS). `acp-sessions`: wicket-fwd's ACP router (`--acp-sessions`), which a box of
# several agent sessions runs (wk-wsqp9.1).
LABEL wicket.entry.features="tcp-ports acp-sessions"

RUN git config --system advice.detachedHead false

WORKDIR /workspace

# No entrypoint of node's: its docker-entrypoint.sh is a shell, and a fork for `$(command -v …)`,
# before every box's own entry, about 10-25 ms of each start under gVisor (#287). wicket always
# starts a box with a command (`wicket-entry …`), which that script would only have exec'd. Without
# one, the box still runs node, as `docker-entrypoint.sh node` did. ENTRYPOINT resets CMD, so this
# order.
ENTRYPOINT []
CMD ["node"]
