param(
    [Parameter(Mandatory = $true)]
    [string]$Domain
)

$clean = $Domain.Trim().TrimEnd('/')
if (-not ($clean -match '^https?://')) {
    $clean = "https://$clean"
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$files = @(
    (Join-Path $root 'index.html'),
    (Join-Path $root 'gizlilik.html'),
    (Join-Path $root 'robots.txt'),
    (Join-Path $root 'sitemap.xml'),
    (Join-Path $root 'js\config.js'),
    (Join-Path $root '.well-known\security.txt')
)

$currentUrl = $null
$configContent = Get-Content (Join-Path $root 'js\config.js') -Raw -Encoding UTF8
if ($configContent -match "siteUrl:\s*'([^']+)'") {
    $currentUrl = $Matches[1].TrimEnd('/')
}

if (-not $currentUrl) {
    Write-Error "js/config.js icinde siteUrl alani bulunamadi."
    exit 1
}

foreach ($file in $files) {
    if (-not (Test-Path $file)) { continue }
    $text = Get-Content $file -Raw -Encoding UTF8
    $updated = $text.Replace($currentUrl, $clean)
    Set-Content $file -Value $updated -Encoding UTF8 -NoNewline
    Write-Host "Guncellendi: $file"
}

Write-Host "`nTamamlandi! CeyGo yeni alan adi: $clean" -ForegroundColor Green
Write-Host "Yayinlamak icin: firebase deploy --only hosting"
