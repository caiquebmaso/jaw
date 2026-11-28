@echo off
title Jaw - Build APK Android (EAS)
set PATH=C:\Users\Caique\AppData\Roaming\fnm\node-versions\v24.21.0\installation;%PATH%
echo ===================================================
echo  JAW - Geracao de APK Instalavel para Android
echo ===================================================
echo.
echo 1. Verificando autenticacao na Expo...
call eas whoami >nul 2>&1
if errorlevel 1 (
    echo Voce ainda nao esta logado na Expo. Faca login agora:
    call eas login
)
echo.
echo 2. Iniciando build do APK na nuvem...
echo (Se perguntar sobre Keystore, pode escolher Yes/Padrao)
echo.
call eas build -p android --profile preview
echo.
echo ===================================================
echo  Finalizado! Copie o link ou escaneie o QR Code
echo  para baixar o arquivo .apk direto no seu celular.
echo ===================================================
pause
