# AWS Emulator for local tests (ADR-0004). AWS publishes no image, only Linux
# packages: this installs a pinned version after checking its signature.
# Bump AWS_EMULATOR_VERSION from
# https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/versions.json
# (the file name drops the version's last part: 1.0.1046.1 → 1.0.1046);
# Dependabot keeps the base image's digest current.
FROM public.ecr.aws/amazonlinux/amazonlinux:2023-minimal@sha256:2e4204014461fc46abcd28b6d2bf6e90ede7b4bd43b83d4a43b5bf8a55abc2b2

ARG AWS_EMULATOR_VERSION=1.0.1046
# AWS's package signing key, as documented in the AWS Emulator user guide.
ARG SIGNING_KEY_FINGERPRINT=98BCF336A3BE53B734E967C52E5BF49BD940F624
ARG TARGETARCH

RUN set -eu; \
    case "$TARGETARCH" in \
      amd64) arch=x86_64 ;; \
      arm64) arch=aarch64 ;; \
      *) echo "unsupported architecture: $TARGETARCH" >&2; exit 1 ;; \
    esac; \
    package="https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/aws-emulator-${AWS_EMULATOR_VERSION}-1-${arch}.rpm"; \
    cd /tmp; \
    curl -fsSL -o key.asc https://downloads.aws.com/keys/gpg/current.asc; \
    curl -fsSL -o aws-emulator.rpm "$package"; \
    curl -fsSL -o aws-emulator.rpm.sig "$package.sig"; \
    gpg --batch --with-colons --show-keys key.asc | grep -q "^fpr:::::::::${SIGNING_KEY_FINGERPRINT}:"; \
    gpg --batch --dearmor -o key.gpg key.asc; \
    gpg --batch --no-default-keyring --keyring ./key.gpg \
      --verify aws-emulator.rpm.sig aws-emulator.rpm; \
    rpm -i aws-emulator.rpm; \
    rm -rf /tmp/*; \
    mkdir -p /home/emulator && chown 1000 /home/emulator

USER 1000
ENV HOME=/home/emulator EMULATOR_BIND_ADDRESS=0.0.0.0 EMULATOR_TELEMETRY=off
ENTRYPOINT ["aws-emulator"]
