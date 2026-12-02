// Moléculas en 3D · visor e interfaz
(() => {
  'use strict';
  const M = window.MOL;
  const { ELEM, COMPUESTOS } = M;
  const $ = (id) => document.getElementById(id);
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ELEMENTOS = ['C', 'H', 'O', 'N', 'Cl'];

  // ---------------------------------------------------------------------------
  // Estado
  // ---------------------------------------------------------------------------
  let modo = 'armar';             // 'armar' | 'formula'
  let comp = COMPUESTOS[0];
  let mol = { atomos: [], enlaces: [] }; // la molécula que se ve
  let cache = null;               // restricciones de geometría de "mol"
  let elemento = 'C', herramienta = 'agregar', primero = null; // primero: átomo elegido al "Unir"
  const objetivos = new Map();    // compuesto → molécula ya acomodada
  const resueltos = { armar: new Set(), formula: new Set() };
  const respuesta = { cuenta: {}, nombre: '', clase: null };
  // en "Escribir la fórmula" las moléculas van numeradas y revueltas para no dar pistas
  const ordenFormula = [...COMPUESTOS].sort(() => Math.random() - 0.5);

  const objetivo = (c) => {
    if (!objetivos.has(c.id)) objetivos.set(c.id, M.construir(c));
    return objetivos.get(c.id);
  };
  const copiar = (m) => ({ atomos: m.atomos.map((a) => ({ ...a })), enlaces: m.enlaces.map((e) => ({ ...e })) });
  const formulaHTML = (c) => M.formulaDe(c);
  const articulo = (c) => (c.id === 'agua' ? 'del' : /a$/.test(c.nombre) || c.id === 'acetona' ? 'de la' : 'del');

  // ---------------------------------------------------------------------------
  // Aviso
  // ---------------------------------------------------------------------------
  let avisoT = 0;
  function aviso(msg) {
    const t = $('mo-toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(avisoT);
    avisoT = setTimeout(() => t.classList.remove('show'), 3400);
  }

  // ---------------------------------------------------------------------------
  // Escena 3D
  // ---------------------------------------------------------------------------
  const visor = $('mo-visor');
  let THREE, scene, camera, renderer, labels, controls, grupo, esferaGeo, cilGeo, pickGeo, matEnlace, matPick;
  let mallasAtomo = [], mallasEnlace = [], sobre = null, distanciaMeta = null;

  function iniciar3D() {
    THREE = window.THREE;
    if (!THREE || !THREE.OrbitControls) { $('mo-msg').textContent = 'No se pudo cargar el visor 3D.'; return false; }
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    camera.position.set(2, 3, 16);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.setAttribute('role', 'img');
    visor.prepend(renderer.domElement);
    labels = new THREE.CSS2DRenderer();
    labels.domElement.className = 'capa-simbolos';
    visor.append(labels.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 60;
    controls.autoRotateSpeed = 1.4;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.95));
    const luz = new THREE.DirectionalLight(0xffffff, 0.85);
    luz.position.set(4, 6, 5);
    scene.add(luz);
    const contra = new THREE.DirectionalLight(0x93c5fd, 0.4);
    contra.position.set(-5, -2, -4);
    scene.add(contra);

    esferaGeo = new THREE.SphereGeometry(1, 40, 28);
    cilGeo = new THREE.CylinderGeometry(0.11, 0.11, 1, 20);
    pickGeo = new THREE.CylinderGeometry(0.34, 0.34, 1, 8);
    matEnlace = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 });
    matPick = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

    new ResizeObserver(redimensionar).observe(visor);
    redimensionar();
    eventosVisor();
    $('mo-msg').remove();
    renderer.setAnimationLoop(cuadro);
    return true;
  }

  function redimensionar() {
    const w = visor.clientWidth, h = visor.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); // sin estilos en px: el lienzo sigue el tamaño del visor (CSS)
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function limpiarGrupo() {
    if (!grupo) return;
    grupo.traverse((o) => {
      if (o.isMesh && o.material !== matEnlace && o.material !== matPick) o.material.dispose();
      if (o.isCSS2DObject) o.element.remove();
    });
    scene.remove(grupo);
  }

  // Vuelve a crear las esferas y los cilindros (cuando cambian los átomos o los enlaces)
  function reconstruir() {
    cache = mol.atomos.length ? M.restricciones(mol) : null;
    if (!scene) return;
    limpiarGrupo();
    grupo = new THREE.Group();
    sobre = null;
    const simbolos = $('mo-simbolos').checked;
    mallasAtomo = mol.atomos.map((a, i) => {
      const info = ELEM[a.el];
      const m = new THREE.Mesh(esferaGeo, new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.35, metalness: 0.05 }));
      m.scale.setScalar(info.r);
      m.userData = { tipo: 'atomo', i };
      if (simbolos) {
        const div = document.createElement('div');
        div.className = 'simbolo' + (a.el === 'H' ? ' chico' : '');
        div.textContent = a.el;
        m.add(new THREE.CSS2DObject(div));
      }
      grupo.add(m);
      return m;
    });
    mallasEnlace = mol.enlaces.map((e) => {
      const cil = [];
      for (let k = 0; k < e.o; k++) { const c = new THREE.Mesh(cilGeo, matEnlace); grupo.add(c); cil.push(c); }
      const pick = new THREE.Mesh(pickGeo, matPick);
      pick.userData = { tipo: 'enlace', e };
      grupo.add(pick);
      return { e, cil, pick };
    });
    scene.add(grupo);
    colocarMallas();
    marcarPrimero();
  }

  const V = () => new THREE.Vector3();
  const ARRIBA = { x: 0, y: 1, z: 0 };
  function colocarMallas() {
    if (!grupo) return;
    mol.atomos.forEach((a, i) => mallasAtomo[i] && mallasAtomo[i].position.set(a.x, a.y, a.z));
    const up = new THREE.Vector3(ARRIBA.x, ARRIBA.y, ARRIBA.z);
    for (const { e, cil, pick } of mallasEnlace) {
      const A = mol.atomos[e.a], B = mol.atomos[e.b];
      const pa = V().set(A.x, A.y, A.z), pb = V().set(B.x, B.y, B.z);
      const dir = V().subVectors(pb, pa), largo = dir.length();
      dir.normalize();
      const medio = V().addVectors(pa, pb).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
      pick.position.copy(medio);
      pick.quaternion.copy(q);
      pick.scale.set(1, largo, 1);
      // enlaces dobles y triples: cilindros paralelos, separados en el plano de los vecinos
      let perp = null;
      if (e.o > 1) {
        const otro = M.vecinos(mol, e.a).find(([j]) => j !== e.b) || M.vecinos(mol, e.b).find(([j]) => j !== e.a);
        let v = otro ? V().set(mol.atomos[otro[0]].x, mol.atomos[otro[0]].y, mol.atomos[otro[0]].z).sub(pa) : V().set(0, 0, 1);
        v.addScaledVector(dir, -v.dot(dir));
        if (v.lengthSq() < 1e-4) v = V().set(1, 0, 0).addScaledVector(dir, -dir.x);
        perp = v.normalize();
      }
      const despl = e.o === 1 ? [0] : e.o === 2 ? [-0.15, 0.15] : [-0.24, 0, 0.24];
      cil.forEach((c, k) => {
        c.position.copy(medio);
        if (perp) c.position.addScaledVector(perp, despl[k]);
        c.quaternion.copy(q);
        const grosor = e.o === 1 ? 1 : 0.72;
        c.scale.set(grosor, largo, grosor);
      });
    }
  }

  function radioMolecula() {
    let r = 1.5;
    for (const a of mol.atomos) r = Math.max(r, Math.hypot(a.x, a.y, a.z) + 0.8);
    return r;
  }
  function ajustarVista() {
    const r = radioMolecula();
    const fov = (camera.fov * Math.PI) / 180;
    const aspecto = Math.min(1, camera.aspect || 1);
    distanciaMeta = Math.max(6, (r / Math.sin(fov / 2)) / Math.max(0.6, aspecto) * 0.78);
  }

  function cuadro() {
    if (modo === 'armar' && cache && mol.atomos.length > 1) {
      M.relajar(mol, 6, cache);
      colocarMallas();
      // si la molécula crece y se sale de la vista, la cámara se aleja
      const fov = (camera.fov * Math.PI) / 180;
      const necesaria = radioMolecula() / Math.sin(fov / 2) / Math.max(0.6, Math.min(1, camera.aspect));
      if (camera.position.length() < necesaria * 0.9) distanciaMeta = necesaria;
    }
    if (distanciaMeta) {
      const d = camera.position.length();
      const nuevo = d + (distanciaMeta - d) * 0.12;
      camera.position.setLength(nuevo);
      if (Math.abs(distanciaMeta - nuevo) < 0.05) distanciaMeta = null;
    }
    controls.autoRotate = $('mo-girar').checked && !reducir;
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  }

  // ---------------------------------------------------------------------------
  // Tocar la molécula
  // ---------------------------------------------------------------------------
  const ray = { r: null, p: null };
  function tocado(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    ray.p = ray.p || new THREE.Vector2();
    ray.r = ray.r || new THREE.Raycaster();
    ray.p.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.r.setFromCamera(ray.p, camera);
    // Los átomos tienen prioridad sobre los enlaces (la zona para tocar un enlace es gruesa y
    // atraviesa los átomos), salvo que el enlace esté claramente más cerca de la cámara.
    const atomos = ray.r.intersectObjects(mallasAtomo, false);
    const enlaces = ray.r.intersectObjects(mallasEnlace.map((b) => b.pick), false);
    if (atomos.length && (!enlaces.length || enlaces[0].distance > atomos[0].distance - 0.5)) return atomos[0].object.userData;
    return enlaces.length ? enlaces[0].object.userData : null;
  }

  function resaltar(obj) {
    if (obj === sobre) return;
    const pintar = (o, on) => {
      if (!o) return;
      if (o.tipo === 'atomo' && mallasAtomo[o.i]) mallasAtomo[o.i].material.emissive.setHex(on ? 0x5b4a10 : (o.i === primero ? 0x7a4a00 : 0));
    };
    pintar(sobre, false);
    sobre = obj;
    pintar(sobre, true);
    renderer.domElement.style.cursor = obj && modo === 'armar' ? 'pointer' : '';
  }

  function marcarPrimero() {
    mallasAtomo.forEach((m, i) => m.material.emissive.setHex(i === primero ? 0x7a4a00 : 0));
  }

  function eventosVisor() {
    let ini = null;
    const el = renderer.domElement;
    el.addEventListener('pointerdown', (ev) => { ini = { x: ev.clientX, y: ev.clientY }; });
    el.addEventListener('pointermove', (ev) => {
      if (modo !== 'armar' || ev.pointerType !== 'mouse' || ev.buttons) return;
      const o = tocado(ev);
      resaltar(o && o.tipo === 'atomo' ? o : null);
    });
    el.addEventListener('pointerleave', () => resaltar(null));
    el.addEventListener('pointerup', (ev) => {
      if (!ini || Math.hypot(ev.clientX - ini.x, ev.clientY - ini.y) > 6) { ini = null; return; }
      ini = null;
      if (modo === 'armar') tocarEnArmado(tocado(ev));
    });
  }

  // ---------------------------------------------------------------------------
  // Armar
  // ---------------------------------------------------------------------------
  const NOMBRE_EL = (el) => ELEM[el].nombre.toLowerCase();
  const ENLACES_TXT = (n) => (n === 1 ? '1 enlace' : `${n} enlaces`);

  function cambioMolecula() {
    sobre = null;
    reconstruir();
    pintarViva();
    ocultarResultado();
  }

  function tocarEnArmado(o) {
    if (!mol.atomos.length) {
      M.agregarAtomo(mol, elemento);
      aviso(`Pusiste un átomo de ${NOMBRE_EL(elemento)}. Ahora toca un átomo para unirle otro.`);
      cambioMolecula();
      return;
    }
    if (!o) { if (primero !== null) { primero = null; marcarPrimero(); } return; }

    if (o.tipo === 'enlace') {
      const e = o.e;
      if (herramienta === 'borrar') {
        const prueba = { atomos: mol.atomos, enlaces: mol.enlaces.filter((x) => x !== e) };
        if (M.componentes(prueba).length > 1) { aviso('Ese enlace sostiene la molécula: si lo quitas se separa. Quita mejor un átomo.'); return; }
        mol.enlaces = prueba.enlaces;
        cambioMolecula();
        return;
      }
      // tocar un enlace cambia simple → doble → triple → simple
      const nuevo = e.o === 3 ? 1 : e.o + 1, extra = nuevo - e.o;
      if (extra > 0 && (M.libres(mol, e.a) < extra || M.libres(mol, e.b) < extra)) {
        if (e.o > 1) { e.o = 1; cambioMolecula(); return; }
        const lleno = M.libres(mol, e.a) < extra ? mol.atomos[e.a] : mol.atomos[e.b];
        aviso(lleno.el === 'H' || lleno.el === 'Cl'
          ? `El ${NOMBRE_EL(lleno.el)} solo forma un enlace simple.`
          : `Para un enlace doble, cada átomo necesita un enlace libre. Quita un hidrógeno del ${NOMBRE_EL(lleno.el)}.`);
        return;
      }
      e.o = nuevo;
      cambioMolecula();
      return;
    }

    const i = o.i, at = mol.atomos[i];
    if (herramienta === 'borrar') {
      if (mol.atomos.length === 1) { mol = { atomos: [], enlaces: [] }; cambioMolecula(); return; }
      const pesadosAntes = mol.atomos.filter((a) => a.el !== 'H').length;
      const r = M.quitarAtomo(mol, i);
      mol = r.mol;
      primero = null;
      const perdidos = pesadosAntes - (at.el !== 'H' ? 1 : 0) - mol.atomos.filter((a) => a.el !== 'H').length;
      if (perdidos > 0) aviso('También se quitó la parte que quedó separada.');
      cambioMolecula();
      return;
    }
    if (herramienta === 'unir') {
      if (primero === null) {
        if (M.libres(mol, i) < 1) { aviso(`Este ${NOMBRE_EL(at.el)} ya tiene sus ${ENLACES_TXT(ELEM[at.el].valencia)}.`); return; }
        primero = i;
        marcarPrimero();
        aviso('Ahora toca el otro átomo que quieres unir.');
        return;
      }
      const j = primero;
      primero = null;
      if (j === i) { marcarPrimero(); return; }
      if (M.enlaceEntre(mol, i, j)) { aviso('Esos átomos ya están unidos. Toca el enlace para hacerlo doble.'); marcarPrimero(); return; }
      if (M.libres(mol, i) < 1) { aviso(`Este ${NOMBRE_EL(at.el)} ya tiene sus ${ENLACES_TXT(ELEM[at.el].valencia)}.`); marcarPrimero(); return; }
      mol.enlaces.push({ a: j, b: i, o: 1 });
      cambioMolecula();
      return;
    }
    // agregar
    if (M.libres(mol, i) < 1) {
      aviso(`Este ${NOMBRE_EL(at.el)} ya tiene sus ${ENLACES_TXT(ELEM[at.el].valencia)}. Toca otro átomo.`);
      return;
    }
    M.agregarAtomo(mol, elemento, i);
    cambioMolecula();
  }

  function completarH() {
    if (!mol.atomos.length) { aviso('Primero pon al menos un átomo.'); return; }
    const n = mol.atomos.length;
    let puestos = 0;
    for (let i = 0; i < n; i++) {
      const faltan = M.libres(mol, i);
      for (let k = 0; k < faltan; k++) { M.agregarAtomo(mol, 'H', i); puestos++; }
    }
    if (!puestos) { aviso('Todos los átomos ya tienen sus enlaces completos.'); return; }
    cambioMolecula();
  }

  function pintarViva() {
    const viva = $('mo-viva');
    if (modo !== 'armar') { viva.textContent = ''; $('mo-pista').textContent = ''; return; }
    if (!mol.atomos.length) { viva.textContent = ''; $('mo-pista').textContent = 'Elige un elemento abajo y toca aquí para poner el primer átomo.'; return; }
    $('mo-pista').textContent = '';
    const libresTot = mol.atomos.reduce((s, _, i) => s + Math.max(0, M.libres(mol, i)), 0);
    viva.innerHTML = `Tu molécula: <b>${M.formulaDe(M.cuenta(mol))}</b>` + (libresTot ? ` <span class="libres">· ${libresTot === 1 ? '1 enlace libre' : libresTot + ' enlaces libres'}</span>` : '');
  }

  // ---------------------------------------------------------------------------
  // Comprobar
  // ---------------------------------------------------------------------------
  function ocultarResultado() { $('mo-resultado').hidden = true; }

  function mostrarResultado(ok, veredicto, items = []) {
    const r = $('mo-resultado');
    r.hidden = false;
    r.classList.toggle('bien', ok);
    $('mo-veredicto').textContent = veredicto;
    $('mo-revision').innerHTML = items.map((i) => `<li class="${i.ok ? 'ok' : 'bad'}"><span aria-hidden="true">${i.ok ? '✓' : '✗'}</span> ${i.txt}</li>`).join('');
    if (matchMedia('(max-width: 1000px)').matches) r.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'nearest' });
  }

  function diferencias(c1, c2) {
    const txt = [];
    for (const el of ELEMENTOS) {
      const d = (c2[el] || 0) - (c1[el] || 0);
      if (d > 0) txt.push(`te ${d === 1 ? 'falta' : 'faltan'} ${d} ${el}`);
      if (d < 0) txt.push(`te ${d === -1 ? 'sobra' : 'sobran'} ${-d} ${el}`);
    }
    return txt.join(', ');
  }

  function comprobarArmado() {
    if (!mol.atomos.length) { aviso('Primero arma la molécula.'); return; }
    const meta = objetivo(comp);
    const cAl = M.cuenta(mol), cOb = M.cuenta(meta);
    const items = [];
    const incompletos = mol.atomos.map((a, i) => [a, M.libres(mol, i)]).filter(([, n]) => n > 0);
    items.push(incompletos.length
      ? { ok: false, txt: `Hay ${incompletos.length === 1 ? 'un átomo' : incompletos.length + ' átomos'} con enlaces libres (${[...new Set(incompletos.map(([a]) => a.el))].join(', ')}). Cada C necesita 4 enlaces, el O 2, el N 3 y el H 1.` }
      : { ok: true, txt: 'Todos los átomos tienen sus enlaces completos.' });
    const mismaFormula = ELEMENTOS.every((el) => (cAl[el] || 0) === (cOb[el] || 0));
    items.push(mismaFormula
      ? { ok: true, txt: `La fórmula es ${M.formulaDe(cAl)}, como debe ser.` }
      : { ok: false, txt: `Tu molécula es ${M.formulaDe(cAl)}, pero ${articulo(comp)} ${comp.nombre.toLowerCase()} es ${comp.formula}: ${diferencias(cAl, cOb)}.` });
    const igual = mismaFormula && !incompletos.length && M.mismaMolecula(mol, meta);
    if (mismaFormula && !incompletos.length && !igual) {
      items.push({ ok: false, txt: 'Tienes los átomos correctos, pero unidos de otra forma (sería otro compuesto, un isómero). Revisa dónde va cada átomo y qué enlaces son dobles.' });
    }
    if (igual) {
      resueltos.armar.add(comp.id);
      pintarComps();
      mostrarFicha();
      aviso(`¡Muy bien! Armaste la molécula ${articulo(comp)} ${comp.nombre.toLowerCase()}.`);
    }
    mostrarResultado(igual, igual ? `¡Correcto! Es la molécula ${articulo(comp)} ${comp.nombre.toLowerCase()}.` : 'Todavía no. Revisa los puntos marcados con ✗.', items);
  }

  function comprobarFormula() {
    const cOb = M.cuenta(objetivo(comp));
    const total = ELEMENTOS.reduce((s, el) => s + (respuesta.cuenta[el] || 0), 0);
    if (!total || !respuesta.nombre || respuesta.clase === null) {
      aviso('Completa las tres partes: los átomos, el nombre y si es orgánico o inorgánico.');
      return;
    }
    const okF = ELEMENTOS.every((el) => (respuesta.cuenta[el] || 0) === (cOb[el] || 0));
    const okN = respuesta.nombre === comp.id;
    const okC = respuesta.clase === comp.organico;
    const items = [
      { ok: okF, txt: okF ? `Fórmula correcta: ${comp.formula}${comp.escrita ? ` (también se escribe ${comp.escrita})` : ''}.` : `La fórmula ${M.formulaDe(respuesta.cuenta) || '—'} no coincide: cuenta otra vez los átomos de cada color.` },
      { ok: okN, txt: okN ? `Sí, es ${comp.nombre.toLowerCase()}.` : 'El nombre no corresponde a esta molécula.' },
      { ok: okC, txt: okC ? `Correcto: es ${comp.organico ? 'orgánico' : 'inorgánico'}.` : `Revisa: ${comp.organico ? 'tiene una cadena o anillo de carbono con hidrógenos' : 'no tiene una cadena de carbono con hidrógenos'}.` },
    ];
    const ok = okF && okN && okC;
    if (ok) {
      resueltos.formula.add(comp.id);
      pintarComps();
      mostrarFicha();
      aviso(`¡Muy bien! Es ${comp.nombre.toLowerCase()}, ${comp.formula}.`);
    }
    mostrarResultado(ok, ok ? '¡Correcto!' : 'Todavía no. Revisa los puntos marcados con ✗.', items);
  }

  function verSolucion() {
    if (modo === 'armar') {
      mol = copiar(objetivo(comp));
      primero = null;
      cambioMolecula();
      if (scene) ajustarVista();
    } else {
      respuesta.cuenta = M.cuenta(objetivo(comp));
      respuesta.nombre = comp.id;
      respuesta.clase = comp.organico;
      pintarRespuesta();
    }
    mostrarFicha();
    mostrarResultado(true, `Esta es la solución: ${comp.nombre.toLowerCase()}, ${comp.formula}.`);
  }

  function mostrarFicha() {
    $('mo-ficha').hidden = false;
    $('ficha-title').textContent = `${comp.nombre} · ${comp.formula}`;
    const fila = (t, d) => `<div><dt>${t}</dt><dd>${d}</dd></div>`;
    $('mo-datos').innerHTML =
      fila('Fórmula molecular', comp.formula + (comp.escrita ? ` (se escribe ${comp.escrita})` : '')) +
      fila('Fórmula desarrollada', comp.desarrollada) +
      fila('Tipo', `${comp.tipo} · <b>${comp.organico ? 'orgánico' : 'inorgánico'}</b>`) +
      fila('Usos en la industria', comp.usos) +
      fila('En el ambiente', comp.ambiente);
  }

  // ---------------------------------------------------------------------------
  // Panel de respuesta (modo fórmula)
  // ---------------------------------------------------------------------------
  function crearContadores() {
    $('mo-contadores').innerHTML = ELEMENTOS.map((el) => `
      <div class="contador" data-el="${el}">
        <span class="bola" style="--c:${ELEM[el].css}" aria-hidden="true"></span>
        <span class="el-nombre"><b>${el}</b> <small>${ELEM[el].nombre}</small></span>
        <button type="button" class="mas-menos" data-d="-1" aria-label="Quitar un ${ELEM[el].nombre.toLowerCase()}">−</button>
        <output class="num" aria-live="polite">0</output>
        <button type="button" class="mas-menos" data-d="1" aria-label="Agregar un ${ELEM[el].nombre.toLowerCase()}">+</button>
      </div>`).join('');
    $('mo-contadores').addEventListener('click', (ev) => {
      const b = ev.target.closest('.mas-menos');
      if (!b) return;
      const el = b.closest('.contador').dataset.el;
      respuesta.cuenta[el] = Math.max(0, Math.min(30, (respuesta.cuenta[el] || 0) + +b.dataset.d));
      ocultarResultado();
      pintarRespuesta();
    });
    const sel = $('mo-nombre');
    sel.add(new Option('Elige…', ''));
    [...COMPUESTOS].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).forEach((c) => sel.add(new Option(c.nombre, c.id)));
    sel.addEventListener('change', () => { respuesta.nombre = sel.value; ocultarResultado(); });
    $('mo-clase').addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      respuesta.clase = b.dataset.c === '1';
      ocultarResultado();
      pintarRespuesta();
    });
  }

  function pintarRespuesta() {
    document.querySelectorAll('.contador').forEach((c) => {
      const n = respuesta.cuenta[c.dataset.el] || 0;
      c.querySelector('.num').textContent = String(n);
      c.classList.toggle('con', n > 0);
    });
    $('mo-formula-alumno').textContent = M.formulaDe(respuesta.cuenta) || '—';
    $('mo-nombre').value = respuesta.nombre;
    $('mo-clase').querySelectorAll('button').forEach((b) => {
      const on = respuesta.clase !== null && (b.dataset.c === '1') === respuesta.clase;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  // ---------------------------------------------------------------------------
  // Compuestos, modo y paleta
  // ---------------------------------------------------------------------------
  function pintarComps() {
    const lista = modo === 'armar' ? COMPUESTOS : ordenFormula;
    const hechos = resueltos[modo];
    $('mo-comps').innerHTML = lista.map((c, k) => {
      const etiqueta = modo === 'armar' ? c.nombre : `Molécula ${k + 1}`;
      return `<button class="comp${c === comp ? ' activo' : ''}${hechos.has(c.id) ? ' resuelto' : ''}" type="button" data-id="${c.id}"
        aria-pressed="${c === comp}">${etiqueta}</button>`;
    }).join('');
    $('mo-comp-titulo').textContent = modo === 'armar' ? 'Compuesto' : 'Molécula';
    $('mo-progreso').textContent = `· ${hechos.size} de ${COMPUESTOS.length} resueltos`;
  }

  function cargar() {
    primero = null;
    ocultarResultado();
    $('mo-ficha').hidden = true;
    const armar = modo === 'armar';
    $('mo-armado').hidden = !armar;
    $('mo-respuesta').hidden = armar;
    if (armar) {
      $('mo-kicker').textContent = 'Arma la molécula de';
      $('mo-titulo').innerHTML = `${comp.nombre} <span class="formula">${comp.formula}${comp.escrita ? ` <small>(${comp.escrita})</small>` : ''}</span>`;
      mol = { atomos: [], enlaces: [] };
    } else {
      $('mo-kicker').textContent = 'Identifica el compuesto y escribe su fórmula';
      $('mo-titulo').textContent = `Molécula ${ordenFormula.indexOf(comp) + 1}`;
      mol = copiar(objetivo(comp));
      respuesta.cuenta = {};
      respuesta.nombre = '';
      respuesta.clase = null;
      pintarRespuesta();
    }
    cambioMolecula();
    if (renderer) {
      renderer.domElement.setAttribute('aria-label', armar
        ? `Visor 3D donde armas la molécula ${articulo(comp)} ${comp.nombre.toLowerCase()}. Gírala arrastrando.`
        : 'Molécula en 3D para identificar. Gírala arrastrando y cuenta los átomos de cada color.');
      if (mol.atomos.length) ajustarVista(); else { distanciaMeta = 9; }
    }
    pintarComps();
  }

  function crearPaleta() {
    $('mo-paleta').innerHTML = ELEMENTOS.map((el) => `
      <button type="button" class="elem${el === elemento ? ' active' : ''}" data-el="${el}" aria-pressed="${el === elemento}" title="${ELEM[el].nombre}">
        <span class="bola" style="--c:${ELEM[el].css}" aria-hidden="true"></span>${el}
      </button>`).join('');
    $('mo-paleta').addEventListener('click', (ev) => {
      const b = ev.target.closest('.elem');
      if (!b) return;
      elemento = b.dataset.el;
      if (herramienta !== 'agregar') ponerHerramienta('agregar');
      $('mo-paleta').querySelectorAll('.elem').forEach((x) => {
        x.classList.toggle('active', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      });
      if (!mol.atomos.length) aviso(`Toca el visor para poner el primer átomo de ${NOMBRE_EL(elemento)}.`);
    });
    $('mo-leyenda').innerHTML = ELEMENTOS.map((el) => `<span><i class="bola" style="--c:${ELEM[el].css}"></i>${el}</span>`).join('');
  }

  const AYUDA = {
    agregar: 'Toca un átomo para unirle uno nuevo del elemento elegido. Toca un enlace para hacerlo doble o triple.',
    unir: 'Toca dos átomos para unirlos (sirve para cerrar anillos). Toca un enlace para hacerlo doble o triple.',
    borrar: 'Toca un átomo o un enlace para quitarlo.',
  };
  function ponerHerramienta(h) {
    herramienta = h;
    primero = null;
    if (scene) marcarPrimero();
    $('mo-herr').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.h === h);
      b.setAttribute('aria-pressed', String(b.dataset.h === h));
    });
    $('mo-ayuda').textContent = AYUDA[h];
  }

  $('mo-herr').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) ponerHerramienta(b.dataset.h); });
  $('mo-modo').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.dataset.m === modo) return;
    modo = b.dataset.m;
    $('mo-modo').querySelectorAll('button').forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    cargar();
  });
  $('mo-comps').addEventListener('click', (ev) => {
    const b = ev.target.closest('.comp');
    if (!b) return;
    comp = COMPUESTOS.find((c) => c.id === b.dataset.id);
    cargar();
  });
  $('mo-simbolos').addEventListener('change', () => reconstruir());
  $('mo-centrar').addEventListener('click', () => {
    if (!camera) return;
    camera.position.set(2, 3, 16).setLength(camera.position.length());
    ajustarVista();
  });
  $('mo-completar').addEventListener('click', completarH);
  $('mo-reiniciar').addEventListener('click', () => { mol = { atomos: [], enlaces: [] }; primero = null; cambioMolecula(); });
  $('mo-comprobar').addEventListener('click', () => (modo === 'armar' ? comprobarArmado() : comprobarFormula()));
  $('mo-solucion').addEventListener('click', verSolucion);

  // ---------------------------------------------------------------------------
  // Inicio
  // ---------------------------------------------------------------------------
  // Solo para pruebas automáticas (index.html?prueba): dice dónde se ve cada átomo en la pantalla
  if (/[?&]prueba\b/.test(location.search)) {
    const pantalla = (x, y, z) => {
      const v = new THREE.Vector3(x, y, z).project(camera), r = renderer.domElement.getBoundingClientRect();
      return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
    };
    window.prueba = {
      atomo: (i) => { const a = mol.atomos[i]; return pantalla(a.x, a.y, a.z); },
      enlace: (k) => { const e = mol.enlaces[k], A = mol.atomos[e.a], B = mol.atomos[e.b]; return pantalla((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); },
      molecula: () => ({ atomos: mol.atomos.map((a) => a.el), enlaces: mol.enlaces.map((e) => [e.a, e.b, e.o]) }),
    };
  }

  $('mo-girar').checked = false;
  crearPaleta();
  crearContadores();
  ponerHerramienta('agregar');
  iniciar3D();
  cargar();
})();
