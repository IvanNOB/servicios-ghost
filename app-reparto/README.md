# Ghost Reparto (app Android)

Abre `https://servicioghost.es/reparto/` dentro de una app y, mientras el repartidor
está en turno, manda su ubicación a la central aunque el celular esté bloqueado
(servicio en primer plano con la notificación fija "Ghost Reparto").
Las pantallas son las mismas de la página: un cambio en `reparto/` llega a la app sin
reinstalar. Solo hace falta una APK nueva si cambia esta carpeta.

- `reparto/app-nativa.js` conecta la página con la ubicación nativa y los avisos.
- GitHub la compila sola (`.github/workflows/app-reparto.yml`). Sin la llave de firma
  solo comprueba que compila; con la llave publica `ghost-reparto.apk` en Releases.
- Para una versión nueva: sube `version` y `versionCode` en `version.json`.

## La llave de firma (una sola vez)

Android solo deja actualizar una app si siempre viene firmada con la misma llave.
Guárdala en un lugar seguro: si se pierde, los repartidores tendrían que desinstalar
la app para instalar la siguiente versión.

1. En tu PC, con Java instalado (viene con Android Studio), en PowerShell:
   ```
   keytool -genkeypair -v -keystore ghost-reparto.jks -alias ghost -keyalg RSA -keysize 2048 -validity 10000
   ```
   Te pide una contraseña y unos datos (nombre, ciudad). Usa una contraseña que guardes.
2. Convierte la llave a texto:
   ```
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("ghost-reparto.jks")) | Set-Clipboard
   ```
3. En GitHub: repositorio `servicios-ghost` → Settings → Secrets and variables →
   Actions → New repository secret. Crea estos cuatro:
   - `ANDROID_KEYSTORE_B64`: pega lo que quedó copiado en el paso 2.
   - `ANDROID_KEYSTORE_PASSWORD`: la contraseña del paso 1.
   - `ANDROID_KEY_ALIAS`: `ghost`
   - `ANDROID_KEY_PASSWORD`: la misma contraseña del paso 1.
4. En GitHub → Actions → "App Android de reparto" → Run workflow (rama `main`).
   La APK queda en Releases como `ghost-reparto.apk`.

## Primera vez en el celular del repartidor

1. Instalar `ghost-reparto.apk` (Android pide permitir instalar desde WhatsApp o el navegador).
2. Copiar el enlace de invitación que le mandó la central, abrir la app y pegarlo
   en "Pega el enlace de invitación". Luego tocar Vincular.
3. Entrar en turno y aceptar la ubicación en **Permitir todo el tiempo**.
4. Tocar "Ajustes de batería y ubicación" y quitar las restricciones de batería.
