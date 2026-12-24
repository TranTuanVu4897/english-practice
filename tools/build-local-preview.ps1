# Windows-only fallback for a managed environment where Node cannot spawn esbuild.
# This preview deliberately disables cloud env configuration. Use npm run build
# outside this environment for the regular deployment build.
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $projectRoot
try {
    New-Item -ItemType Directory -Path '.scratch' -Force | Out-Null
    $nativeEsbuild = Join-Path $projectRoot 'node_modules\@esbuild\win32-x64\esbuild.exe'
    if (-not (Test-Path -LiteralPath $nativeEsbuild)) { throw 'Install dependencies first.' }
    $buildArgs = @('src/main.tsx','--bundle','--outfile=dist/assets/app.js','--format=esm','--define:import.meta.env={}','--minify')
    $buildProcess = Start-Process -FilePath $nativeEsbuild -ArgumentList $buildArgs -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput '.scratch\esbuild.out' -RedirectStandardError '.scratch\esbuild.err'
    Get-Content -LiteralPath '.scratch\esbuild.out' -ErrorAction SilentlyContinue
    Get-Content -LiteralPath '.scratch\esbuild.err' -ErrorAction SilentlyContinue
    if ($buildProcess.ExitCode -ne 0) { throw 'Preview build failed.' }
    python tools/prepare-preview.py
    if ($LASTEXITCODE -ne 0) { throw 'Preparing preview failed.' }
    Write-Output 'Serve with: python -m http.server 5173 --bind 127.0.0.1 --directory dist'
} finally {
    Pop-Location
}
