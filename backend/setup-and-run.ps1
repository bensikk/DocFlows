param(
	[string]$PgHost = "localhost",
	[int]$PgPort = 5432,
	[string]$PgSuperUser = "postgres",
	[string]$PgSuperPassword = "",
	[string]$DbName = "docflow",
	[string]$DbUser = "docflow_user",
	[string]$DbUserPassword = "admin",
	[switch]$RunSeed
)

$ErrorActionPreference = "Stop"

function Write-Step([string]$message) {
	Write-Host "[DocFlow setup] $message" -ForegroundColor Cyan
}

if ([string]::IsNullOrWhiteSpace($PgSuperPassword)) {
	$secure = Read-Host "Enter PostgreSQL superuser password for '$PgSuperUser'" -AsSecureString
	$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
	try {
		$PgSuperPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
	} finally {
		if ($bstr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
	}
}

$psql = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psql) {
	throw "psql is not found in PATH. Install PostgreSQL client tools and rerun this script."
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$env:PGPASSWORD = $PgSuperPassword

Write-Step "Checking PostgreSQL connection"
& psql -h $PgHost -p $PgPort -U $PgSuperUser -d postgres -v ON_ERROR_STOP=1 -c "SELECT 1;" | Out-Null

Write-Step "Creating role if missing: $DbUser"
$createRoleSql = @"
DO
`$do`
BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$DbUser') THEN
		CREATE ROLE "$DbUser" WITH LOGIN PASSWORD '$DbUserPassword';
	END IF;
END
`$do`;
"@
& psql -h $PgHost -p $PgPort -U $PgSuperUser -d postgres -v ON_ERROR_STOP=1 -c $createRoleSql | Out-Null

Write-Step "Creating database if missing: $DbName"
$dbExists = (& psql -h $PgHost -p $PgPort -U $PgSuperUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$DbName';").Trim()
if ($dbExists -ne "1") {
	& psql -h $PgHost -p $PgPort -U $PgSuperUser -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$DbName\" OWNER \"$DbUser\";" | Out-Null
}

Write-Step "Granting privileges"
& psql -h $PgHost -p $PgPort -U $PgSuperUser -d postgres -v ON_ERROR_STOP=1 -c "GRANT ALL PRIVILEGES ON DATABASE \"$DbName\" TO \"$DbUser\";" | Out-Null

$grantSchemaSql = @"
GRANT USAGE, CREATE ON SCHEMA public TO "$DbUser";
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO "$DbUser";
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO "$DbUser";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO "$DbUser";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO "$DbUser";
"@
& psql -h $PgHost -p $PgPort -U $PgSuperUser -d $DbName -v ON_ERROR_STOP=1 -c $grantSchemaSql | Out-Null

$envPath = Join-Path $root ".env"
$databaseUrl = "postgresql://$DbUser:$DbUserPassword@$PgHost`:$PgPort/$DbName?schema=public"

if (-not (Test-Path $envPath)) {
	Write-Step "Creating .env"
	@(
		"DATABASE_URL=\"$databaseUrl\""
		"JWT_SECRET=\"change_this_secret\""
		"ADMIN_PASSWORD=\"Admin123!\""
	) | Set-Content -Path $envPath -Encoding UTF8
} else {
	Write-Step "Updating DATABASE_URL in .env"
	$content = Get-Content $envPath -Raw
	if ($content -match "(?m)^DATABASE_URL=") {
		$content = [Regex]::Replace($content, "(?m)^DATABASE_URL=.*$", "DATABASE_URL=\"$databaseUrl\"")
	} else {
		$content = "DATABASE_URL=\"$databaseUrl\"`r`n" + $content
	}
	Set-Content -Path $envPath -Value $content -Encoding UTF8
}

Write-Step "Installing dependencies"
npm install

Write-Step "Generating Prisma client"
npm run prisma:generate

Write-Step "Applying migrations"
npm run prisma:migrate

if ($RunSeed) {
	Write-Step "Running seed"
	npm run seed
}

Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
Write-Host "[DocFlow setup] Done. Database '$DbName' and role '$DbUser' are ready." -ForegroundColor Green
