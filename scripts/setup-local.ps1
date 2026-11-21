$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $projectRoot ".env.local"

if (Test-Path -LiteralPath $envPath) {
  throw ".env.local already exists. Keep your existing settings and edit that file instead."
}

$hostName = Read-Host "MySQL host (press Enter for localhost)"
if ([string]::IsNullOrWhiteSpace($hostName)) {
  $hostName = "localhost"
}

$portInput = Read-Host "MySQL port (press Enter for 3306)"
$port = 3306
if (-not [string]::IsNullOrWhiteSpace($portInput)) {
  $parsedPort = 0
  if (-not [int]::TryParse($portInput, [ref]$parsedPort) -or $parsedPort -lt 1 -or $parsedPort -gt 65535) {
    throw "Enter a valid MySQL port between 1 and 65535."
  }
  $port = $parsedPort
}

$userName = Read-Host "MySQL username (press Enter for root)"
if ([string]::IsNullOrWhiteSpace($userName)) {
  $userName = "root"
}

$securePassword = Read-Host "MySQL password (input is hidden)" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
}
finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
}

$random = [Security.Cryptography.RandomNumberGenerator]::Create()
$secretBytes = New-Object byte[] 32
try {
  $random.GetBytes($secretBytes)
}
finally {
  $random.Dispose()
}
$sessionSecret = [BitConverter]::ToString($secretBytes).Replace("-", "").ToLowerInvariant()
$databaseUrl = "mysql://{0}:{1}@{2}:{3}/habit_tracker" -f `
  [Uri]::EscapeDataString($userName), `
  [Uri]::EscapeDataString($password), `
  $hostName, `
  $port
$envContents = "DATABASE_URL=$databaseUrl`r`nSESSION_SECRET=$sessionSecret`r`n"
$utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($envPath, $envContents, $utf8WithoutBom)

Remove-Variable password
Write-Output "Saved MySQL settings in .env.local."
Write-Output "Creating the database and tables..."
Push-Location $projectRoot
try {
  & npm.cmd run db:setup
  if ($LASTEXITCODE -ne 0) {
    throw "Database setup failed. Check your MySQL credentials and permissions, then rerun npm.cmd run db:setup after fixing .env.local."
  }
}
finally {
  Pop-Location
}

Write-Output "Setup complete. Start the app with: npm.cmd run dev"
