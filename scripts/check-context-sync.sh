#!/usr/bin/env bash
set -euo pipefail

# 1. Enforce root AGENTS.md instruction budget
if [ -f "AGENTS.md" ]; then
  LINES=$(wc -l < AGENTS.md)
  BYTES=$(wc -c < AGENTS.md)
  if [ "$LINES" -gt 100 ] || [ "$BYTES" -gt 24000 ]; then
    echo "ERROR: AGENTS.md exceeds budget (${LINES} lines, ${BYTES} bytes). Limit: 100 lines / 24,000 bytes."
    exit 1
  fi
fi

# 2. Check local changes if Git is initialized
if [ ! -d ".git" ]; then
  echo "OK: AGENTS.md budget valid (Git not initialized yet)."
  exit 0
fi

CHANGED=$({ git diff --name-only HEAD; git diff --cached --name-only; } | sort -u)
CODE=$(echo "$CHANGED" | grep -E '^(src|app|pages|components|lib|packages)/' || true)
CTX=$(echo "$CHANGED" | grep -E '^(memory-bank/|AGENTS\.md$|docs/(adr|architecture|contracts)/)' || true)
ARCH=$(echo "$CHANGED" | grep -E '^docs/(architecture|adr)/' || true)

if [ -n "$CODE" ] && [ -z "$CTX" ]; then
  echo "ERROR: Code changed without updating AI context (memory-bank/tasks/*, AGENTS.md, or docs/)."
  exit 1
fi
if [ -n "$CODE" ] && [ -z "$ARCH" ]; then
  echo "WARNING: Code changed without updating docs/architecture/ or docs/adr/ (use skip-arch label if intentional)."
fi

# 3. Warn if backend contract changed without reviewing/updating frontend types or mock JSON (drift guard)
CONTRACT_CHG=$(echo "$CHANGED" | grep -E '^docs/contracts/(openapi\.yaml|backend-summary\.md)$' || true)
MOCK_CHG=$(echo "$CHANGED" | grep -E '^src/(data|types)/' || true)
if [ -n "$CONTRACT_CHG" ] && [ -z "$MOCK_CHG" ]; then
  echo "WARNING: Backend contract changed without updating src/data/ or src/types/ — check for JSON mock schema drift!"
fi

echo "OK: Context sync check passed."
