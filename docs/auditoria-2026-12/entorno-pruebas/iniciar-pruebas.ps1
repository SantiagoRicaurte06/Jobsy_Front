# Entorno de PRUEBAS aislado de Jobsy (no toca la base de desarrollo 55432 ni los repositorios).
#   Codigo:   copia de HEAD de cada repo (git archive; sin cambios locales sin confirmar) en $Destino\src
#   Base:     cluster propio en $Destino\pgdata, puerto 55433, base jobsy_api
#   Puertos:  APIs 18081-18087, MID 19090, Front 4300
# Uso:  .\iniciar-pruebas.ps1            arranca (exporta el codigo y crea la base la primera vez)
#       .\iniciar-pruebas.ps1 -Exportar  vuelve a copiar el codigo confirmado de los tres repos
#       .\iniciar-pruebas.ps1 -Recrear   borra la base de pruebas y la vuelve a crear
#       .\iniciar-pruebas.ps1 -Detener   detiene todo
# Rutas configurables: JOBSY_PRUEBAS (destino), JOBSY_REPOS (carpeta con los tres repos),
# JOBSY_PG_BIN (bin de PostgreSQL), JOBSY_GO (go.exe).
param([switch]$Detener, [switch]$Recrear, [switch]$Exportar)
$ErrorActionPreference = 'Stop'
$raiz  = if ($env:JOBSY_PRUEBAS) { $env:JOBSY_PRUEBAS } else { Join-Path $env:USERPROFILE 'jobsy-pruebas' }
$repos = if ($env:JOBSY_REPOS) { $env:JOBSY_REPOS } else { (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path }
$pg    = if ($env:JOBSY_PG_BIN) { $env:JOBSY_PG_BIN } else { Split-Path (Get-Command pg_ctl.exe -ErrorAction Stop).Source }
$go    = if ($env:JOBSY_GO) { $env:JOBSY_GO } else { (Get-Command go.exe -ErrorAction Stop).Source }
$src  = Join-Path $raiz 'src'
$bin  = Join-Path $raiz 'bin'
$logs = Join-Path $raiz 'logs'
$data = Join-Path $raiz 'pgdata'
$puertoPg = 55433
New-Item -ItemType Directory -Force $bin, $logs, $src | Out-Null

$apis = @(
  @('core',          'Core_api',          18081, 'CORE_API_HTTP_PORT','CORE_API_RUN_MODE','CORE_API_PGUSER','CORE_API_PGPASS','CORE_API_PGHOST','CORE_API_PGPORT','CORE_API_PGDATABASE','CORE_API_PGSCHEMA'),
  @('usuarios',      'Usuarios_Api',      18082, 'API_CRUD_HTTP_PORT','API_CRUD_RUN_MODE','API_CRUD_DB_USER','API_CRUD_DB_PASSWORD','API_CRUD_DB_HOST','API_CRUD_DB_PORT','API_CRUD_TIENDA_PGDB','API_CRUD_TIENDA_PGDSHEMA'),
  @('empleo',        'Empleo_API',        18083, 'CRUD_EMPLEO_HTTP_PORT','CRUD_EMPLEO_RUNMODE','CRUD_EMPLEO_PGUSER','CRUD_EMPLEO_PGPASSWORD','CRUD_EMPLEO_PGHOST','CRUD_EMPLEO_PGPORT','CRUD_EMPLEO_PGDATABASE','CRUD_EMPLEO_PGSCHEMA'),
  @('catalogo',      'Catalogo_api',      18084, 'CATALOGO_API_HTTP_PORT','CATALOGO_API_RUN_MODE','CATALOGO_API_PGUSER','CATALOGO_API_PGPASS','CATALOGO_API_PGHOST','CATALOGO_API_PGPORT','CATALOGO_API_PGDATABASE','CATALOGO_API_PGSCHEMA'),
  @('tienda',        'Tienda_APi',        18085, 'CRUD_TIENDA_HTTP_PORT','CRUD_TIENDA_RUNMODE','CRUD_TIENDA_PGUSER','CRUD_TIENDA_PGPASSWORD','CRUD_TIENDA_PGHOST','CRUD_TIENDA_PGPORT','CRUD_TIENDA_PGDATABASE','CRUD_TIENDA_PGSCHEMA'),
  @('suscripciones', 'suscripciones_API', 18086, 'CRUD_SUSCRIPCIONES_HTTP_PORT','CRUD_SUSCRIPCIONES_RUNMODE','CRUD_SUSCRIPCIONES_PGUSER','CRUD_SUSCRIPCIONES_PGPASSWORD','CRUD_SUSCRIPCIONES_PGHOST','CRUD_SUSCRIPCIONES_PGPORT','CRUD_SUSCRIPCIONES_PGDATABASE','CRUD_SUSCRIPCIONES_PGSCHEMA'),
  @('soporte',       'Soporte_API',       18087, 'CRUD_SOPORTE_HTTP_PORT','CRUD_SOPORTE_RUNMODE','CRUD_SOPORTE_PGUSER','CRUD_SOPORTE_PGPASSWORD','CRUD_SOPORTE_PGHOST','CRUD_SOPORTE_PGPORT','CRUD_SOPORTE_PGDATABASE','CRUD_SOPORTE_PGSCHEMA')
)
$procesos = @($apis | % { "pruebas-$($_[0])" }) + 'pruebas-mid'

function Detener-Todo {
  Get-Process -Name $procesos -ErrorAction SilentlyContinue | Stop-Process -Force
  if (Test-Path $data) { & "$pg\pg_ctl.exe" -D $data -m fast stop 2>$null | Out-Null }
}
if ($Detener) { Detener-Todo; return }

# ---- Codigo: solo lo confirmado (HEAD) de cada repo ----
# Los servicios corren con la copia como carpeta de trabajo y la bloquean.
if ($Exportar) { Get-Process -Name $procesos -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep -Seconds 1 }
foreach ($r in 'Jobsy_API', 'MID_JOBSY', 'Jobsy_Front') {
  $destino = Join-Path $src $r
  if ($Exportar -and (Test-Path $destino)) {
    # Primero el enlace a node_modules, sin recorrerlo: Remove-Item -Recurse de PowerShell 5.1
    # puede seguir la union y borrar el node_modules real del repositorio.
    $enlace = Join-Path $destino 'node_modules'
    if (Test-Path $enlace) { [IO.Directory]::Delete($enlace) }
    Remove-Item -Recurse -Force $destino
  }
  if (-not (Test-Path $destino)) {
    New-Item -ItemType Directory -Force $destino | Out-Null
    $tar = Join-Path $raiz "$r.tar"
    git -C (Join-Path $repos $r) archive -o $tar HEAD
    if ($LASTEXITCODE -ne 0) { throw "no se pudo exportar $r" }
    tar -xf $tar -C $destino; Remove-Item $tar
    if ($r -eq 'Jobsy_Front') {
      $envFront = Join-Path $destino 'src\environments\environment.ts'
      (Get-Content $envFront -Raw).Replace('http://localhost:9090/api', 'http://localhost:19090/api') | Set-Content -Encoding utf8 -NoNewline $envFront
      New-Item -ItemType Junction -Path (Join-Path $destino 'node_modules') -Target (Join-Path $repos 'Jobsy_Front\node_modules') | Out-Null
    }
  }
}

# ---- Base de datos ----
$env:PGPASSWORD = 'postgres'; $env:PGCLIENTENCODING = 'UTF8'
if ($Recrear) { Detener-Todo; if (Test-Path $data) { Remove-Item -Recurse -Force $data } }
if (-not (Test-Path $data)) {
  $pw = Join-Path $raiz 'pw.txt'; Set-Content -Encoding ascii $pw 'postgres'
  & "$pg\initdb.exe" -D $data -U postgres --pwfile=$pw -E UTF8 --locale=C -A scram-sha-256 | Out-Null
  Remove-Item $pw
}
& "$pg\pg_ctl.exe" -D $data status *> $null
# Proceso propio: si postgres hereda la consola de quien llama, muere con ella
# (0xC0000142) y una tuberia dejaria a PowerShell esperando su stdout.
if ($LASTEXITCODE -ne 0) {
  Start-Process "$pg\pg_ctl.exe" -ArgumentList @('-D', "`"$data`"", '-o', "`"-p $puertoPg`"", '-l', "`"$logs\postgres.log`"", 'start') -WindowStyle Hidden
  for ($i = 0; $i -lt 30; $i++) {
    & "$pg\pg_isready.exe" -h localhost -p $puertoPg *> $null
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 1
  }
  if ($LASTEXITCODE -ne 0) { throw 'postgres de pruebas no respondio' }
}

$existe = & "$pg\psql.exe" -h localhost -p $puertoPg -U postgres -Atc "select 1 from pg_database where datname='jobsy_api'"
if ($existe -ne '1') {
  & "$pg\createdb.exe" -h localhost -p $puertoPg -U postgres jobsy_api
  # Mismo orden que el despliegue: initdb 01-04, migraciones desde 2026-10 y 05-06.
  $utf8 = New-Object Text.UTF8Encoding $false
  $sql = @('SET client_min_messages = warning;')
  '01_jobsy.sql','02_usuarios.sql','03_secuencias.sql','04_develop_2026-10.sql' | % { $sql += [IO.File]::ReadAllText("$src\Jobsy_API\deploy\initdb\$_", $utf8) }
  Get-ChildItem "$src\Jobsy_API\*\database\migrations\*.go" | Where-Object { $_.Name -ge '20261001' } | Sort-Object Name | % {
    $up = [regex]::Match([IO.File]::ReadAllText($_.FullName, $utf8), '(?s)\) Up\(\) \{(.*?)\n\}').Groups[1].Value
    [regex]::Matches($up, '(?s)m\.SQL\(`(.*?)`\)') | % { $sql += $_.Groups[1].Value }
  }
  '05_auditoria.sql','06_seed_horarios.sql' | % { $sql += [IO.File]::ReadAllText("$src\Jobsy_API\deploy\initdb\$_", $utf8) }
  $archivo = Join-Path $logs 'carga-inicial.sql'
  [IO.File]::WriteAllText($archivo, ($sql -join "`n"), $utf8)
  & "$pg\psql.exe" -h localhost -p $puertoPg -U postgres -d jobsy_api -q -1 -v ON_ERROR_STOP=1 -f $archivo
  if ($LASTEXITCODE -ne 0) { throw 'fallo la carga inicial de la base de pruebas' }
  # shortcut: provisional mientras deploy/initdb no cargue todos los estados del catalogo
  # (SantiagoRicaurte06/Jobsy_API#31); retirar cuando se corrija.
  & "$pg\psql.exe" -h localhost -p $puertoPg -U postgres -d jobsy_api -q -1 -v ON_ERROR_STOP=1 -f (Join-Path $PSScriptRoot 'estados-faltantes.sql')
  if ($LASTEXITCODE -ne 0) { throw 'fallo el paso provisional del catalogo' }
}

# ---- Servicios ----
Get-Process -Name $procesos -ErrorAction SilentlyContinue | Stop-Process -Force
foreach ($a in $apis) {
  $nombre, $dir, $puerto = $a[0], $a[1], $a[2]
  $exe = Join-Path $bin "pruebas-$nombre.exe"
  $carpeta = Join-Path $src "Jobsy_API\$dir"
  Push-Location $carpeta; & $go build -o $exe .; Pop-Location
  if ($LASTEXITCODE -ne 0) { throw "fallo la compilacion de $dir" }
  $valores = @($puerto, 'dev', 'postgres', 'postgres', 'localhost', $puertoPg, 'jobsy_api', $nombre)
  (0..7 | % { "$($a[$_ + 3])=$($valores[$_])" }) | Set-Content -Encoding ascii (Join-Path $carpeta '.env')
  Start-Process $exe -WorkingDirectory $carpeta -WindowStyle Hidden `
    -RedirectStandardOutput "$logs\$nombre.log" -RedirectStandardError "$logs\$nombre.err.log"
}

$mid = Join-Path $bin 'pruebas-mid.exe'
Push-Location (Join-Path $src 'MID_JOBSY'); & $go build -o $mid .; Pop-Location
if ($LASTEXITCODE -ne 0) { throw 'fallo la compilacion del MID' }
# shortcut: secretos fijos de pruebas, nunca usar fuera de este entorno.
$env:MID_JWT_SECRETO = 'solo-pruebas-aisladas-jobsy-0123456789abcdef'
$env:MID_SECRETO_PASARELA = 'solo-pruebas-pasarela-0123456789abcdef'
$env:MID_PUERTO = '19090'
$env:MID_ORIGENES = 'http://localhost:4300,http://127.0.0.1:4300'
$env:MID_URL_PUBLICA = 'http://localhost:19090'
$env:MID_URL_FRONT = 'http://localhost:4300'
$env:MID_DIR_ARCHIVOS = Join-Path $raiz 'archivos'
$nombres = 'CORE','USUARIOS','EMPLEO','CATALOGO','TIENDA','SUSCRIPCIONES','SOPORTE'
for ($i = 0; $i -lt 7; $i++) { Set-Item "env:MID_URL_$($nombres[$i])" "http://localhost:$(18081 + $i)" }
Start-Process $mid -WorkingDirectory (Join-Path $src 'MID_JOBSY') -WindowStyle Hidden `
  -RedirectStandardOutput "$logs\mid.log" -RedirectStandardError "$logs\mid.err.log"

Write-Host "Listo: DB $puertoPg, APIs 18081-18087, MID 19090. Front: cd $src\Jobsy_Front; npx ng serve --port 4300"
