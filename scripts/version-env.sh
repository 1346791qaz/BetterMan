#!/usr/bin/env bash
# Shared version numbering for web and Android builds (needs full git history).
# BUILD       = commit count, used as the Android versionCode and the update version 1.0.BUILD
# MIN_NATIVE  = build number of the last commit that changed the Android shell; older APKs can't run newer web bundles
set -euo pipefail
BUILD=$(git rev-list --count HEAD)
LAST_NATIVE=$(git log -1 --format=%H -- android capacitor.config.json)
MIN_NATIVE=$(git rev-list --count "$LAST_NATIVE")
{
  echo "BUILD=$BUILD"
  echo "VERSION=1.0.$BUILD"
  echo "APP_VERSION=1.0.$BUILD"
  echo "VITE_APP_VERSION=1.0.$BUILD"
  echo "MIN_NATIVE=$MIN_NATIVE"
} >> "$GITHUB_ENV"
echo "Version 1.0.$BUILD (needs native build $MIN_NATIVE+)"
