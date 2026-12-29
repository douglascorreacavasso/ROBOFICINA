# Prova o instalador num Windows limpo: anterior -> atual, abre, responde, sem sobra do atualizador antigo, desinstala.
param([Parameter(Mandatory)][string]$Atual, [Parameter(Mandatory)][string]$Anterior, [Parameter(Mandatory)][string]$Versao)
$ErrorActionPreference = 'Stop'
$chave = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\DouglasCorreaCavasso.ROBOFICINA_is1'
function Instalar($exe) {
  $p = Start-Process (Resolve-Path $exe) -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/LOG=instalar.log' -Wait -PassThru
  if ($p.ExitCode -ne 0) { Get-Content instalar.log -Tail 40; throw "instalador saiu com $($p.ExitCode)" }
}
Instalar $Anterior
$pasta = (Get-ItemProperty $chave).InstallLocation
New-Item -ItemType Directory -Force "$pasta\_atualizador" | Out-Null; Set-Content "$pasta\_atualizador\sobra.txt" 'antigo'
Instalar $Atual
$d = Get-ItemProperty $chave
if ($d.DisplayVersion -ne $Versao) { throw "versão instalada: $($d.DisplayVersion)" }
if (Test-Path "$pasta\_atualizador") { throw 'o atualizador antigo continuou na pasta' }
if (Get-ScheduledTask -TaskName 'Atualizar ROBOFICINA' -ErrorAction SilentlyContinue) { throw 'ficou tarefa agendada' }
if (Get-ChildItem $pasta -Recurse -Filter 'atualizador*.ps1') { throw 'o atualizador veio junto' }
$a = Start-Process "$pasta\ROBOFICINA.exe" -PassThru; $ok = $false
foreach ($i in 1..60) { Start-Sleep 2; try { $r = Invoke-WebRequest 'http://127.0.0.1:47871/' -UseBasicParsing -TimeoutSec 5; if ($r.StatusCode -eq 200) { $ok = $true; break } } catch { } }
if (-not $ok) { throw 'o programa abriu mas não respondeu em 2 minutos' }
$doc = Invoke-WebRequest 'http://127.0.0.1:47871/documentos/loona.docx' -UseBasicParsing -TimeoutSec 20
if ($doc.StatusCode -ne 200 -or $doc.RawContentLength -lt 100000) { throw 'o documento da Loona não veio no instalador' }
Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($pasta) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 3
Start-Process $d.UninstallString.Trim('"') -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -Wait
Start-Sleep 5
if (Test-Path "$pasta\ROBOFICINA.exe") { throw 'a desinstalação deixou o programa' }
Write-Host "PASS: $Versao instala por cima, abre, responde, traz os documentos, não traz o atualizador e desinstala."
