@echo off
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0Backup_Malgudi.ps1" %*
set "MALGUDI_BACKUP_EXIT=%ERRORLEVEL%"
pause
exit /b %MALGUDI_BACKUP_EXIT%
