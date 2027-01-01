// Cuando esta página corre dentro de la app Android Ghost Reparto (app-reparto/),
// la ubicación sale del servicio nativo y sigue llegando con el celular bloqueado.
// En el navegador no hace nada: turno.js usa el GPS de la página.
(() => {
'use strict';
const cap=window.Capacitor;
const plugins=cap?.isNativePlatform?.()?cap.Plugins:null;
const bg=plugins?.BackgroundGeolocation||null,notas=plugins?.LocalNotifications||null;
let vigilante=null,serie=0,aviso=1;
window.RepartoNativo=Object.freeze({
  activo:!!bg,
  // Llama alPunto({lat,lng,precision}) con cada posición; alError('permiso'|'gps').
  async iniciar(alPunto,alError){
    if(!bg)return false;
    if(vigilante!==null)return true;
    const s=++serie;
    const id=await bg.addWatcher({
      backgroundTitle:'Ghost Reparto',
      backgroundMessage:'Compartiendo tu ubicación con la central mientras estás en turno.',
      requestPermissions:true,stale:false,distanceFilter:10,
    },(pos,err)=>{
      if(s!==serie)return;
      if(err){alError(err.code==='NOT_AUTHORIZED'?'permiso':'gps');return}
      if(pos)alPunto({lat:pos.latitude,lng:pos.longitude,precision:pos.accuracy});
    });
    if(s!==serie){bg.removeWatcher({id}).catch(()=>{});return false}
    vigilante=id;
    return true;
  },
  async detener(){
    serie++;
    if(vigilante===null)return;
    const id=vigilante;vigilante=null;
    await bg.removeWatcher({id}).catch(()=>{});
  },
  // Ajustes de la app: ubicación "Permitir todo el tiempo" y batería sin restricciones.
  ajustes(){return bg?.openSettings().catch(()=>{})},
  async avisar(titulo,texto){
    if(!notas)return;
    try{
      if((await notas.checkPermissions()).display!=='granted')await notas.requestPermissions();
      await notas.schedule({notifications:[{id:aviso++,title:titulo,body:texto}]});
    }catch{}
  },
});
})();
