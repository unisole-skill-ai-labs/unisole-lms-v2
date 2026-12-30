# Local pre-commit / pre-push check to keep AI context & architecture alive (Windows PowerShell)
$ErrorActionPreference = "Stop"

# 1. Enforce root AGENTS.md instruction budget
if (Test-Path "AGENTS.md") {
  $lines = (Get-Content "AGENTS.md").Count
  $bytes = (Get-Item "AGENTS.md").Length
  if ($lines -gt 100 -or $bytes -gt 24000) {
    Write-Error "AGENTS.md exceeds budget ($lines lines, $bytes bytes). Limit: 100 lines / 24,000 bytes."
    exit 1
  }
}

# 2. Check staged/working changes against main (if git repo exists)
if (-not (Test-Path ".git")) {
  Write-Host "OK: AGENTS.md budget valid (Git not initialized yet)." -ForegroundColor Green
  exit 0
}

$changed = @(git diff --name-only HEAD; git diff --cached --name-only) | Sort-Object -Unique
$code = $changed | Where-Object { $_ -match '^(src|app|pages|components|lib|packages)/' }
$ctx  = $changed | Where-Object { $_ -match '^(memory-bank/|AGENTS\.md$|docs/(adr|architecture|contracts)/)' }
$arch = $changed | Where-Object { $_ -match '^docs/(architecture|adr)/' }

if ($code.Count -gt 0 -and $ctx.Count -eq 0) {
  Write-Warning "Code changed without updating AI context (memory-bank/tasks/*, AGENTS.md, or docs/)."
  Write-Warning "Update context before committing so future AI sessions stay accurate."
  exit 1
}
if ($code.Count -gt 0 -and $arch.Count -eq 0) {
  Write-Warning "Code changed without updating docs/architecture/ or docs/adr/ (unless PR will use skip-arch)."
}

Write-Host "OK: Context sync check passed." -ForegroundColor Green
