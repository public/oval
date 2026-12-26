# artifact-server 0.2.0 (plannotator, MIT/Apache-2.0) on wicket's agent image, which brings the box's
# entry, forwarder and certificates. The app and its own node come unchanged from the release image.
# BASE: the installation's agent image, wicket/claude-code:<build> (scripts in README.md).
ARG BASE
FROM ghcr.io/plannotator/artifact-server@sha256:a8addd4b2277fe18e40e9d37fa8c736e4924b67fefff76ec042342e47ae29092 AS app
FROM ${BASE}
COPY --from=app /opt/artifact-server /opt/artifact-server
COPY --from=app /usr/local/bin/node /opt/artifact-server/node
