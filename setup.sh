#!/usr/bin/env sh
set -eu
npm ci
npm test
npm run web:build
printf '\nMugna is ready. Run npm run web:dev to open the local editor.\n'
