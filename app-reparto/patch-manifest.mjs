// Agrega al AndroidManifest.xml que genera Capacitor los permisos de ubicación
// en segundo plano y de avisos. Se ejecuta en GitHub tras `npx cap add android`.
import { readFileSync, writeFileSync, existsSync } from "fs";

const path = "android/app/src/main/AndroidManifest.xml";
if (!existsSync(path)) {
  console.error("No se encontró AndroidManifest.xml");
  process.exit(1);
}
let xml = readFileSync(path, "utf8");
const permisos = [
  "android.permission.ACCESS_COARSE_LOCATION",
  "android.permission.ACCESS_FINE_LOCATION",
  "android.permission.ACCESS_BACKGROUND_LOCATION",
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_LOCATION",
  "android.permission.WAKE_LOCK",
  "android.permission.POST_NOTIFICATIONS",
];
const nuevos = permisos.filter((p) => !xml.includes(`"${p}"`))
  .map((p) => `    <uses-permission android:name="${p}" />`).join("\n");
if (nuevos) xml = xml.replace(/<manifest([^>]*)>/, `<manifest$1>\n${nuevos}`);
writeFileSync(path, xml);
console.log("Permisos listos en el manifest.");
