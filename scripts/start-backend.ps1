# Carga variables desde backend/.env y arranca Spring Boot conectado a MongoDB Atlas
$envFile = Join-Path $PSScriptRoot "..\backend\.env"
if (Test-Path $envFile) {
  Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
      $parts = $line.Split("=", 2)
      $key = $parts[0].Trim()
      $val = $parts[1].Trim()
      [Environment]::SetEnvironmentVariable($key, $val, "Process")
    }
  }
  if ($env:MONGODB_URI -and -not $env:SPRING_DATA_MONGODB_URI) {
    $env:SPRING_DATA_MONGODB_URI = $env:MONGODB_URI
  }
  if ($env:JWT_SECRET -and -not $env:APP_JWT_SECRET) {
    $env:APP_JWT_SECRET = $env:JWT_SECRET
  }
  if ($env:ADMIN_EMAIL -and -not $env:APP_ADMIN_EMAIL) {
    $env:APP_ADMIN_EMAIL = $env:ADMIN_EMAIL
  }
  if ($env:ADMIN_PASSWORD -and -not $env:APP_ADMIN_PASSWORD) {
    $env:APP_ADMIN_PASSWORD = $env:ADMIN_PASSWORD
  }
  if ($env:CORS_ORIGINS -and -not $env:APP_CORS_ORIGINS) {
    $env:APP_CORS_ORIGINS = $env:CORS_ORIGINS
  }
  Write-Host "Variables cargadas desde backend\.env" -ForegroundColor Green
} else {
  Write-Host "Aviso: no existe backend\.env, usando configuracion por defecto." -ForegroundColor Yellow
}

mvn -f (Join-Path $PSScriptRoot "..\backend\pom.xml") spring-boot:run
