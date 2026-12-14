import jpeg from "npm:jpeg-js@0.4.4";
import { LIMIT,validateJpeg } from "./image.ts";

function image(w:number,h:number):Uint8Array {
  const data=new Uint8Array(w*h*4); data.fill(255);
  return new Uint8Array(jpeg.encode({data,width:w,height:h},85).data);
}
function rejects(fn:()=>unknown) {
  let rejected=false;try{fn();}catch(_){rejected=true;}
  if(!rejected)throw new Error("Se aceptó un archivo inválido");
}
Deno.test("fotografía válida se recodifica",()=>{
  const result=validateJpeg(image(20,12));
  const decoded=jpeg.decode(result,{useTArray:true});
  if(decoded.width!==20||decoded.height!==12)throw new Error("Dimensiones incorrectas");
});
Deno.test("rechaza archivo no JPEG y JPEG truncado",()=>{
  rejects(()=>validateJpeg(new Uint8Array([137,80,78,71,13,10,26,10])));
  rejects(()=>validateJpeg(new Uint8Array([255,216,255,224,1,2,3,4])));
});
Deno.test("rechaza dimensiones y tamaño excesivos",()=>{
  rejects(()=>validateJpeg(image(1601,2)));
  const bytes=new Uint8Array(LIMIT+1);bytes.set([255,216,255]);
  rejects(()=>validateJpeg(bytes));
});
