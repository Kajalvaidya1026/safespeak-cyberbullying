@echo off
echo =======================================================
echo PostgreSQL Password Reset Utility
echo =======================================================
echo.
echo NOTE: You MUST right-click this file and select "Run as Administrator"
echo for this to work!
echo.

set PG_DATA=C:\Program Files\PostgreSQL\16\data
set PG_BIN=C:\Program Files\PostgreSQL\16\bin

if not exist "%PG_DATA%\pg_hba.conf" (
    echo ERROR: Cannot find pg_hba.conf at %PG_DATA%
    pause
    exit /b
)

echo Backing up pg_hba.conf...
copy /Y "%PG_DATA%\pg_hba.conf" "%PG_DATA%\pg_hba.conf.bak" >nul

echo.
echo Modifying pg_hba.conf to allow passwordless login...
powershell -Command "(Get-Content '%PG_DATA%\pg_hba.conf') -replace 'scram-sha-256', 'trust' -replace 'md5', 'trust' | Set-Content '%PG_DATA%\pg_hba.conf'"

echo.
echo Restarting PostgreSQL Service...
net stop postgresql-x64-16
net start postgresql-x64-16

echo.
echo Resetting the 'postgres' user password to 'admin'...
"%PG_BIN%\psql.exe" -U postgres -h localhost -c "ALTER USER postgres WITH PASSWORD 'admin';"
"%PG_BIN%\psql.exe" -U postgres -h localhost -c "CREATE DATABASE cyberbullying_db;" 2>nul
echo (It is okay if it says the database already exists)

echo.
echo Restoring original pg_hba.conf...
copy /Y "%PG_DATA%\pg_hba.conf.bak" "%PG_DATA%\pg_hba.conf" >nul

echo.
echo Restarting PostgreSQL Service to re-enable security...
net stop postgresql-x64-16
net start postgresql-x64-16

echo.
echo =======================================================
echo SUCCESS! Your PostgreSQL password is now: admin
echo The database cyberbullying_db has also been created!
echo =======================================================
pause
