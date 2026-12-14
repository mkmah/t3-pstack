#!/usr/bin/env bash
# Print the CHANGES.md entry for one version, without its heading.
#   bash tools/release-notes.sh <version>
set -euo pipefail
version=${1:?usage: release-notes.sh <version>}
awk -v v="$version" '
  index($0, "## " v " - ") == 1 { found = 1; next }
  found && /^## / { exit }
  found { print }
' CHANGES.md
