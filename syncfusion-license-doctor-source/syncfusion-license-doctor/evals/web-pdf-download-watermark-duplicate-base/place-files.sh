#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
# node_modules is excluded by packagers and .gitignore, so the sample install tree is stored as _node_modules
mv _node_modules node_modules
