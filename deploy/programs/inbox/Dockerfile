# Plannotator Inbox 0.29.64 (plannotator, MIT or Apache-2.0) on wicket's agent image, which brings the box's entry,
# forwarder, certificates and node. The program is the release's own binary, checked against its sha256.
# BASE: the installation's agent image, wicket/claude-code:<build> (README.md).
ARG BASE
FROM ${BASE}
ARG VERSION=0.29.64
ARG SHA256=4ca49105514fad6673e9365eb82bc4adb2eab3c6b152352443ea12d708182a5b
RUN set -eu; cd /tmp; \
    curl -fsSL --proto '=https' -o p.gz "https://github.com/backnotprop/plannotator/releases/download/v${VERSION}/plannotator-linux-x64.gz"; \
    echo "${SHA256}  p.gz" | sha256sum -c --quiet; gunzip p.gz; install -m 0755 p /usr/local/bin/plannotator; rm -f p
