#!/usr/bin/env bash
# Build with a positive list, before any authenticated request or candidate execution.
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
mkdir -p "$dir"/{auth,tests/offline/fixtures,scripts/acceptance,src/platform,src/site,tools}
cp auth/{sandbox,plan}.mjs "$dir/auth/"
cp tests/offline/fixtures/chinese_convert.js "$dir/tests/offline/fixtures/"
cp -r tests/offline/{node_modules,package.json} "$dir/tests/offline/"
cp scripts/acceptance/{file-quality,test-data,quality-tools,epubcheck,cover,mirrors,cases,download-files}.mjs "$dir/scripts/acceptance/"
cp src/platform/data-sources.js "$dir/src/platform/"
cp src/site/{mapped-text,chapter-status}.js "$dir/src/site/"
cp package.json "$dir/"
cp -r "${ESJ_QUALITY_TOOLS:-/tmp/esj-quality-tools}"/{jdk-21.0.13.1+2-jre,epubcheck-5.4.0} "$dir/tools/"
mkdir "$dir/esj-data"
node --input-type=module -e '
  import {openccData, brotliData} from "./src/platform/data-sources.js";
  import {offlineBytes} from "./scripts/acceptance/test-data.mjs";
  import {writeFile} from "node:fs/promises";
  for (const spec of [openccData, brotliData]) await writeFile(process.argv[1] + "/" + spec.sha, await offlineBytes(spec));
' "$dir/esj-data"
chmod -R a+rX "$dir"
docker build --no-cache --network=none -t esj-auth-local -f - "$dir" <<'IMAGE'
FROM mcr.microsoft.com/playwright@sha256:3f936b2fe433744e8e63bb238a2659b9eb1fdd201d7aa65e4c43f2a84726f97c
COPY . /audit/
ENV ESJ_QUALITY_TOOLS=/audit/tools XDG_CACHE_HOME=/audit HOME=/tmp
USER 1000:1000
ENTRYPOINT ["/bin/sh","-c","cd /audit && exec node auth/sandbox.mjs"]
IMAGE
