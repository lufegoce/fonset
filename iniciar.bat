@echo off
title FONSET - Iniciando aplicacion...
color 0A
chcp 65001 >nul

echo.
echo  ================================================
echo   FONSET - Secretaria de Seguridad Medellin
echo  ================================================
echo.

:: Verificar Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERROR] Node.js no esta instalado.
    echo.
    echo  Descargalo en: https://nodejs.org  (version LTS)
    echo  Asegurate de marcar "Add to PATH" durante la instalacion.
    echo.
    pause
    exit /b 1
)
echo  [OK] Node.js: && node --version
echo.

:: Verificar que exista el backend
if not exist "%~dp0backend\package.json" (
    echo  [ERROR] No se encontro el directorio backend.
    echo  Ejecuta este script desde la carpeta raiz del proyecto FONSET.
    pause
    exit /b 1
)

:: Instalar dependencias del backend
if not exist "%~dp0backend\node_modules" (
    echo  [1/5] Instalando dependencias del backend...
    pushd "%~dp0backend" && call npm install && popd
) else (
    echo  [1/5] Dependencias backend: OK
)

:: Instalar dependencias del frontend
if not exist "%~dp0frontend\node_modules" (
    echo  [2/5] Instalando dependencias del frontend...
    pushd "%~dp0frontend" && call npm install && popd
) else (
    echo  [2/5] Dependencias frontend: OK
)

:: Asegurar que tailwindcss v3 este instalado
if not exist "%~dp0frontend\node_modules\tailwindcss" (
    echo  Instalando tailwindcss v3...
    pushd "%~dp0frontend" && call npm install -D tailwindcss@3 autoprefixer postcss && popd
)

:: Compilar TypeScript del backend
echo.
echo  [3/5] Compilando TypeScript backend...
pushd "%~dp0backend"
call .\node_modules\.bin\tsc
if %errorlevel% neq 0 (
    echo  [ERROR] Fallo la compilacion TypeScript.
    popd
    pause
    exit /b 1
)

:: Copiar .env al directorio build
copy /Y ".env" "build\.env" >nul

:: Ejecutar migraciones usando el build compilado
echo  Ejecutando migraciones...
call node build/ace.js migration:run --force
if %errorlevel% neq 0 (
    echo.
    echo  [ERROR] Fallo en migraciones. Verifica PostgreSQL y backend\.env:
    echo    DB_HOST=localhost  DB_PORT=5432  DB_NAME=fonset_db
    echo    DB_USER=fonset_user  DB_PASSWORD=fonset2026
    popd
    pause
    exit /b 1
)

:: Seeds (datos iniciales)
echo  [4/5] Cargando datos iniciales...
call node build/ace.js db:seed
popd

:: Iniciar backend en nueva ventana
echo.
echo  ================================================
echo   Iniciando servicios...
echo  ================================================
echo.
echo  Iniciando backend en puerto 3333...
start "FONSET Backend (no cerrar)" cmd /k "title FONSET Backend && cd /d %~dp0backend && node build/bin/server.js"

:: Esperar que el backend arranque
timeout /t 4 /nobreak >nul

:: Compilar frontend
echo  [5/5] Compilando frontend React...
pushd "%~dp0frontend"
call npm run build
if %errorlevel% neq 0 (
    echo  [ERROR] Fallo la compilacion del frontend.
    popd
    pause
    exit /b 1
)
popd

:: Copiar dist a htdocs
echo  Copiando frontend a htdocs...
if not exist "C:\xampp\htdocs\fonset" mkdir "C:\xampp\htdocs\fonset"
xcopy /E /Y /Q "%~dp0frontend\dist\*" "C:\xampp\htdocs\fonset\"

echo.
echo  ================================================
echo   FONSET listo!
echo  ================================================
echo.
start "" "http://localhost:8080"
echo   URL:      http://localhost:8080
echo   Backend:  http://localhost:3333
echo.
echo   Usuario:  admin@fonset.medellin.gov.co
echo   Clave:    Fonset2026*
echo.
echo  No cierres la ventana "FONSET Backend".
echo.
pause
