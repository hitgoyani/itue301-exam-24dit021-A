param([switch]$Publish, [switch]$AntigravityReady)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Remote = 'https://github.com/hitgoyani/itue301-exam-24dit021-A.git'
$PublicUrl = 'https://github.com/hitgoyani/itue301-exam-24dit021-A'
$env:GIT_TERMINAL_PROMPT = '0'

function Run-Git {
  git @args
  if ($LASTEXITCODE -ne 0) { throw "Git failed: $($args[0])" }
}

Push-Location -LiteralPath $Root
try {
  $branch = Run-Git branch --show-current
  if ($branch -ne 'main') { throw 'The submission branch must be main.' }
  if ((Run-Git remote get-url origin) -ne $Remote -or (Run-Git remote get-url --push origin) -ne $Remote) {
    throw 'The configured origin fetch or push URL does not match the exam repository.'
  }
  node docs/audit-submission.js
  if ($LASTEXITCODE -ne 0) { throw 'Candidate secret, image or PDF checks failed.' }
  if (-not $Publish) { 'Preflight complete. Git index, commits and remote are untouched.'; return }
  if (-not $AntigravityReady) { throw 'Frontend, README and PDF must be confirmed complete by Antigravity.' }
  $remoteLine = Run-Git -c http.sslBackend=openssl ls-remote --heads origin refs/heads/main
  if ($remoteLine) {
    $remoteSha = ($remoteLine -split '\s+')[0]
    git merge-base --is-ancestor $remoteSha HEAD
    if ($LASTEXITCODE -ne 0) { throw 'Remote main already has work outside local history. Reconcile it before submission.' }
  }
  $existingStage = Run-Git diff --cached --name-only
  if ($existingStage) { throw 'Pre-existing staged changes require inspection before the final commit.' }
  Run-Git add -- .gitignore .env.example README.md 24DIT021_SetB_Report.pdf backend frontend docs evidence
  node docs/audit-submission.js --staged
  if ($LASTEXITCODE -ne 0) { throw 'Staged checks failed. Review the index before committing.' }
  Run-Git diff --cached --stat
  Run-Git commit -m 'Submit MediSlot Set B practical examination'
  $localSha = Run-Git rev-parse HEAD
  Run-Git -c http.sslBackend=openssl -c credential.interactive=never push -u origin refs/heads/main:refs/heads/main
  $published = Run-Git -c http.sslBackend=openssl -c credential.helper= ls-remote $Remote refs/heads/main
  $publishedSha = ($published -split '\s+')[0]
  if ($publishedSha -ne $localSha) { throw 'The public remote SHA does not match the local commit.' }
  $publicStatus = curl.exe --silent --show-error --location --output NUL --write-out '%{http_code}' "$PublicUrl/commit/$localSha"
  if ($LASTEXITCODE -ne 0 -or $publicStatus -ne '200') { throw 'The commit page was not anonymously readable.' }
  foreach ($file in 'backend/server.js','frontend/src/App.jsx','README.md','24DIT021_SetB_Report.pdf') {
    $fileStatus = curl.exe --silent --show-error --location --output NUL --write-out '%{http_code}' "https://raw.githubusercontent.com/hitgoyani/itue301-exam-24dit021-A/$localSha/$file"
    if ($LASTEXITCODE -ne 0 -or $fileStatus -ne '200') { throw "Public verification failed for $file." }
  }
  [pscustomobject]@{ Repository = $PublicUrl; Commit = $localSha; PublicHttpStatus = $publicStatus }
} finally {
  Pop-Location
}
