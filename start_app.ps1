$ErrorActionPreference = 'Stop'

$projectRoot = $PSScriptRoot
$workDir = Join-Path $projectRoot 'work'
$venvDir = Join-Path $workDir '.venv'
$pythonPath = Join-Path $venvDir 'Scripts\python.exe'
$stdoutLog = Join-Path $workDir 'smart-notes.log'
$stderrLog = Join-Path $workDir 'smart-notes-error.log'
$buildInfoPath = Join-Path $projectRoot 'smart_notes\backend\build_info.py'

function Show-LaunchError([string]$message) {
    try {
        Add-Type -AssemblyName PresentationFramework
        [System.Windows.MessageBox]::Show(
            $message,
            'Smart Notes Launch Error',
            [System.Windows.MessageBoxButton]::OK,
            [System.Windows.MessageBoxImage]::Error
        ) | Out-Null
    } catch {
        Write-Error $message
    }
}

function Get-ListeningProcessId([int]$targetPort) {
    $listener = Get-NetTCPConnection -State Listen -LocalPort $targetPort -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if ($null -ne $listener) {
        return [int]$listener.OwningProcess
    }
    $pattern = "^\s*TCP\s+\S+:$targetPort\s+\S+\s+LISTENING\s+(\d+)\s*$"
    $line = netstat.exe -ano -p tcp 2>$null | Select-String -Pattern $pattern | Select-Object -First 1
    if ($null -ne $line -and $line.Line -match $pattern) {
        return [int]$Matches[1]
    }
    return $null
}

function Test-ProjectProcess([int]$targetProcessId) {
    try {
        $process = Get-CimInstance Win32_Process -Filter "ProcessId = $targetProcessId" -ErrorAction Stop
        if ($null -eq $process -or [string]::IsNullOrWhiteSpace($process.ExecutablePath)) {
            return $false
        }
        return [System.IO.Path]::GetFileName($process.ExecutablePath) -match '^python' -and
            $process.CommandLine -match 'smart_notes\.backend\.main:app'
    } catch {
        return $false
    }
}

if (-not (Test-Path -LiteralPath $workDir)) {
    New-Item -ItemType Directory -Force -Path $workDir | Out-Null
}

if (-not (Test-Path -LiteralPath $pythonPath)) {
    $sysPython = Get-Command python -ErrorAction SilentlyContinue
    if ($null -eq $sysPython) {
        Show-LaunchError "Python 3.11+ not found in PATH."
        exit 1
    }
    & $sysPython.Source -m venv $venvDir
    if ($LASTEXITCODE -ne 0) {
        Show-LaunchError "Failed to create virtual environment at $venvDir"
        exit 1
    }
}

$runtimeRequirements = Join-Path $projectRoot 'requirements.txt'
$requirementsStamp = Join-Path $workDir '.requirements-sha256'
$requirementsHash = (Get-FileHash -LiteralPath $runtimeRequirements -Algorithm SHA256).Hash
$installedRequirementsHash = if (Test-Path -LiteralPath $requirementsStamp) {
    (Get-Content -LiteralPath $requirementsStamp -Raw).Trim()
} else { '' }

if ($requirementsHash -ne $installedRequirementsHash) {
    try {
        & $pythonPath -m pip install --disable-pip-version-check -r $runtimeRequirements
        if ($LASTEXITCODE -ne 0) { throw "pip exit code $LASTEXITCODE" }
        Set-Content -LiteralPath $requirementsStamp -Value $requirementsHash -NoNewline
    } catch {
        Show-LaunchError "Failed to install runtime dependencies.`n$($_.Exception.Message)"
        exit 1
    }
}

$buildLine = Select-String -LiteralPath $buildInfoPath -Pattern '^APP_BUILD\s*=\s*"([^"]+)"$' | Select-Object -First 1
$schemaLine = Select-String -LiteralPath $buildInfoPath -Pattern '^API_SCHEMA_VERSION\s*=\s*(\d+)$' | Select-Object -First 1
$requiredBuild = if ($null -ne $buildLine) { $buildLine.Matches[0].Groups[1].Value } else { '1.0.0' }
$requiredApiSchema = if ($null -ne $schemaLine) { [int]$schemaLine.Matches[0].Groups[1].Value } else { 1 }
$requiredRevision = $null
try {
    $requiredRevision = (& $pythonPath -c "import sys; sys.path.insert(0, r'$projectRoot'); from smart_notes.backend.build_info import SOURCE_REVISION; print(SOURCE_REVISION)" 2>$null | Select-Object -First 1)
    if ($null -ne $requiredRevision) { $requiredRevision = "$requiredRevision".Trim() }
} catch { $requiredRevision = $null }

$port = $null
$appUrl = $null
$healthUrl = $null
$running = $false

foreach ($candidatePort in 8010..8020) {
    $candidateUrl = "http://127.0.0.1:$candidatePort"
    try {
        $version = Invoke-RestMethod -Uri "$candidateUrl/api/app/version" -TimeoutSec 2
        $ownerProcessId = Get-ListeningProcessId $candidatePort
        if ($version.app_id -eq 'smart-notes' -and
            $version.api_schema -eq $requiredApiSchema -and
            $version.build -eq $requiredBuild -and
            $null -ne $requiredRevision -and
            $version.revision -eq $requiredRevision -and
            $null -ne $ownerProcessId -and
            (Test-ProjectProcess $ownerProcessId)) {
            $port = $candidatePort
            $appUrl = $candidateUrl
            $healthUrl = "$candidateUrl/api/health"
            $running = $true
            break
        }
        if ($version.app_id -eq 'smart-notes' -and $null -ne $ownerProcessId -and (Test-ProjectProcess $ownerProcessId)) {
            Stop-Process -Id $ownerProcessId -Force
            foreach ($attempt in 1..20) {
                Start-Sleep -Milliseconds 100
                if ($null -eq (Get-ListeningProcessId $candidatePort)) { break }
            }
            if ($null -eq (Get-ListeningProcessId $candidatePort)) {
                $port = $candidatePort
                $appUrl = $candidateUrl
                $healthUrl = "$candidateUrl/api/health"
                break
            }
        }
    } catch {}

    $occupiedProcessId = Get-ListeningProcessId $candidatePort
    if ($null -eq $occupiedProcessId) {
        $port = $candidatePort
        $appUrl = $candidateUrl
        $healthUrl = "$candidateUrl/api/health"
        break
    }
}

if ($null -eq $port) {
    $port = 8021
    $appUrl = "http://127.0.0.1:$port"
    $healthUrl = "$appUrl/api/health"
}

if (-not $running) {
    Start-Process -FilePath $pythonPath `
        -ArgumentList '-m', 'uvicorn', 'smart_notes.backend.main:app', '--host', '127.0.0.1', '--port', "$port" `
        -WorkingDirectory $projectRoot `
        -WindowStyle Hidden `
        -RedirectStandardOutput $stdoutLog `
        -RedirectStandardError $stderrLog

    foreach ($attempt in 1..30) {
        Start-Sleep -Milliseconds 500
        try {
            $null = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 2
            $running = $true
            break
        } catch {
            $running = $false
        }
    }
}

if (-not $running) {
    Show-LaunchError "Smart Notes failed to start within 15 seconds. Check logs:`n$stderrLog"
    exit 1
}

Start-Process $appUrl
