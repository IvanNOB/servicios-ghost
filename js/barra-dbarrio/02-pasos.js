    function mover(e) {
      if (arrastre?.id!==e.pointerId) return;
      if (!arrastre.fantasma && Math.hypot(e.clientX-arrastre.x,e.clientY-arrastre.y)<7) return;
      if (!arrastre.fantasma) {
        evitarClick = true;
        if (box.dataset.vasoVista!=='foto') box.querySelector('[data-vaso-ver="foto"]').click();
        arrastre.fantasma = icono.cloneNode();
        arrastre.fantasma.className = 'barra-gomita-en-mano';
        box.ownerDocument.body.append(arrastre.fantasma);
        window.addEventListener('blur',limpiar);
        arrastre.observador = new MutationObserver(() => { if (!box.isConnected) limpiar(); });
        arrastre.observador.observe(box.closest('#vistaCarta'),{childList:true});
      }
      arrastre.fantasma.style.left = e.clientX+'px';
      arrastre.fantasma.style.top = e.clientY+'px';
      const punto = puntoSobreVaso(e);
      box.classList.toggle('barra-recibiendo',!!punto);
      if (punto) {
        dulces.style.setProperty('--sitio-x',punto.x+'%');
        dulces.style.setProperty('--sitio-y',punto.y+'%');
      }
    }
    function soltar(e) {
      if (arrastre?.id!==e.pointerId) return;
      const punto = arrastre.fantasma && puntoSobreVaso(e);
      if (punto) {
        const pieza = e.currentTarget === elegir ? null : e.currentTarget;
        if (pieza) {
          const anterior = posiciones[id] || {};
          posiciones[id] = {...anterior,piezas:{...anterior.piezas,[piezas.indexOf(pieza)]:punto}};
        } else posiciones[id] = punto;
        box.dataset.gomitasPos = JSON.stringify(posiciones);
        seleccionar(true);
        ubicar(posiciones[id]);
        caer({x:e.clientX,y:e.clientY},pieza);
      }
      limpiar();
    }
    for (const origen of [elegir,...piezas]) {
      origen.addEventListener('pointerdown',iniciar);
      origen.addEventListener('pointermove',mover);
      origen.addEventListener('pointerup',soltar);
      origen.addEventListener('pointercancel',limpiar);
      origen.addEventListener('lostpointercapture',limpiar);
    }
    elegir.addEventListener('click',e => {
      if (!evitarClick || e.detail===0) {
        const activa = !nombres().includes(nombre);
        seleccionar(activa);
        if (activa) {
          if (box.dataset.vasoVista!=='foto') box.querySelector('[data-vaso-ver="foto"]').click();
          ubicar(posiciones[id]);
          caer();
        }
      }
      evitarClick=false;
    });
  });
  box.addEventListener('vaso-reiniciar',() => {
    box.dataset.surtido = '';
    box.dataset.gomitasPos = '';
    posiciones = {};
    mostrarFoto(null);
    mostrar(0);
  });
  let paso;
  function mostrar(i, encuadrar = false) {
    if (i > 1 && !botones.some(b => b.getAttribute('aria-pressed') === 'true')) i = 1;
    if (i !== 1) hielo?.terminar();
    sincronia();
    paso = i;
    if (i !== 3) sellar(false);
    box.dataset.pasoBarra = i;
    grupos.forEach((g,j) => { g.hidden = j !== i; });
    [...nav.children].forEach((b,j) => {
      if (i === j) b.setAttribute('aria-current','step');
      else b.removeAttribute('aria-current');
    });
    titulo.textContent = titulos[i];
    listo.hidden = i !== 3;
    avanzar.hidden = i === 3;
    avanzar.textContent = ['Elegir sabor','Elegir gomitas','Revisar mi vaso'][i] || '';
    avanzar.disabled = i === 1 && !box.querySelector('[data-vaso-sabor][aria-pressed="true"]');
    if (encuadrar && matchMedia('(max-width:760px)').matches) {
      nav.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  avanzar.addEventListener('click', () => { mostrar(Math.min(paso+1,3),true); nav.children[paso].focus({preventScroll:true}); });
  function servir(boton) {
    if (box.dataset.vasoVista !== 'foto') box.querySelector('[data-vaso-ver="foto"]').click();
    mostrarFoto(boton);
    hielo?.servir(boton);
    if(paso===1) avanzar.disabled=false;
  }
  for(const boton of botones) {
    boton.addEventListener('click',() => queueMicrotask(() => { if(box.isConnected) servir(boton); }));
  }
  let dedo = null;
  function apuntar(e) {
    const r=escena.getBoundingClientRect();
    hielo.dirigir(((e.clientX-r.left)/r.width-.24)/.52);
  }
  escena.addEventListener('pointerdown',e => {
    if(box.dataset.vasoVista!=='foto' || !hielo || paso!==1 || !marcado() || !e.isPrimary || e.button!==0) return;
    dedo=e.pointerId;
    escena.setPointerCapture(dedo);
    if(!hielo.sirviendo) servir(marcado());
    apuntar(e);
  });
  escena.addEventListener('pointermove',e => { if(e.pointerId===dedo) apuntar(e); });
  escena.addEventListener('lostpointercapture',() => { dedo=null; hielo?.soltar(); });
  box.addEventListener('change',e => {
    if(!e.target.matches('[data-vaso-tamano]') || reducido.matches) return;
    escena.animate([{translate:'0 -22%',opacity:.5},{offset:.75,translate:'0 1.5%',opacity:1},{translate:'0 0'}],
      {duration:420,easing:'cubic-bezier(.23,.8,.3,1)'});
  });
  function sellar(cerrada) {
    box.classList.toggle('barra-sellada',cerrada);
    tapa.setAttribute('aria-pressed',String(cerrada));
    guiaTapa.textContent = cerrada ? 'Vaso sellado.' : 'Toca la tapa o bájala con el dedo para sellar.';
  }
  function empaque() {
    box.classList.toggle('barra-para-llevar',empaqueControl.checked);
    if (!empaqueControl.checked) sellar(false);
    guiaTapa.hidden = !empaqueControl.checked;
  }
  let presion = null;
  let tapaArrastrada = false;
  tapa.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !empaqueControl.checked) return;
    presion = {id:e.pointerId,y:e.clientY};
    tapaArrastrada = false;
    tapa.setPointerCapture(e.pointerId);
  });
  tapa.addEventListener('pointermove', e => {
    if (presion?.id !== e.pointerId) return;
    const distancia = e.clientY-presion.y;
    if (Math.abs(distancia)<4 && !tapaArrastrada) return;
    tapaArrastrada = true;
    const avance = Math.max(0,Math.min(1,(box.classList.contains('barra-sellada') ? 1 : 0)+distancia/24));
    tapa.style.setProperty('--separacion',(avance-1)*32+'%');
  });
  tapa.addEventListener('pointerup', e => {
    if (presion?.id === e.pointerId && tapaArrastrada && Math.abs(e.clientY-presion.y)>6) {
      sellar(e.clientY>presion.y);
    }
  });
  tapa.addEventListener('lostpointercapture', () => {
    presion = null;
    tapa.style.removeProperty('--separacion');
  });
  tapa.addEventListener('click', e => {
    if (!tapaArrastrada || e.detail===0) sellar(!box.classList.contains('barra-sellada'));
    tapaArrastrada = false;
  });
  box.addEventListener('vaso-agregado', () => { if (empaqueControl.checked) sellar(true); });
  box.addEventListener('change',empaque);
  empaque();
  box.classList.add('barra');
  mostrar(pasoInicial || 0);
}
