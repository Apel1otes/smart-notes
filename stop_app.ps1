# Stop a running Smart Notes server (ports 8010-8021) by process identity.
$ErrorActionPreference = 'SilentlyContinue'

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

$stopped = 0
foreach ($candidatePort in 8010..8021) {
    $owner = Get-ListeningProcessId $candidatePort
    if ($null -eq $owner) { continue }
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $owner" -ErrorAction SilentlyContinue
    if ($null -eq $process) { continue }
    if ($process.CommandLine -match 'smart_notes\.backend\.main:app') {
        Stop-Process -Id $owner -Force -ErrorAction SilentlyContinue
        $stopped++
        Start-Sleep -Milliseconds 300
    }
}
Write-Output "stopped=$stopped"
