$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
$constPath = Join-Path $root "..\src\constants.ts"
if (-not (Test-Path $constPath)) { Write-Error "constants.ts not found at $constPath"; exit 1 }
$const = Get-Content $constPath -Raw
$catMatches = [regex]::Matches($const,"\{[^}]*id:\s*'([^']+)'\s*,\s*title:\s*'([^']+)'")
$cats = @()
foreach($m in $catMatches){ $cats += [PSCustomObject]@{id=$m.Groups[1].Value; title=$m.Groups[2].Value}}
if($cats.Count -eq 0){ Write-Output "No categories parsed from constants.ts" }

$files = Get-ChildItem -Path (Join-Path $root "..\src\services\database") -Filter 'imageData-*.ts' -File -Recurse
$counts = @{}
foreach($f in $files){
    $t = Get-Content $f.FullName -Raw
    $matches = [regex]::Matches($t,'"category"\s*:\s*"([^"]*)"')
    foreach($mm in $matches){
        $raw = $mm.Groups[1].Value
        $norm = $raw.ToLower().Trim() -replace '\s+',' ' -replace 'ler$|lar$',''
        if(-not $counts.ContainsKey($norm)){ $counts[$norm]=0 }
        $counts[$norm]++
    }
}

Write-Output "--- Category counts (based on imageData tags.category normalized) ---"
foreach($c in $cats){
    $id = $c.id
    $title = $c.title
    $norm = $id.ToLower().Trim() -replace '\s+',' ' -replace 'ler$|lar$',''
    $cnt = 0
    if($counts.ContainsKey($norm)){ $cnt = $counts[$norm] }
    Write-Output ("{0} ({1}) => {2} items - {3}" -f $title, $id, $cnt, (if($cnt -ge 4){"OK"}{"INSUFFICIENT"}))
}

Write-Output ""
Write-Output "--- All normalized categories found in data (top first) ---"
$counts.GetEnumerator() | Sort-Object -Property Value -Descending | ForEach-Object{ Write-Output ("{0} : {1}" -f $_.Key,$_.Value) }

# List categories with <4 items
Write-Output ""
Write-Output "--- Categories with fewer than 4 items ---"
$cats | ForEach-Object{
    $norm = $_.id.ToLower().Trim() -replace '\s+',' ' -replace 'ler$|lar$',''
    $cnt = 0
    if($counts.ContainsKey($norm)){ $cnt = $counts[$norm] }
    if($cnt -lt 4){ Write-Output ("{0} ({1}) => {2}") -f $_.title, $_.id, $cnt }
}

exit 0
