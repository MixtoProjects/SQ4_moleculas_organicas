// Moléculas · modelo químico (sin dibujo)
//  - datos de los compuestos (escritos en una notación corta tipo SMILES)
//  - la molécula como grafo: átomos y enlaces (simple, doble, triple)
//  - geometría 3D: se acomoda sola respetando longitudes de enlace y ángulos (VSEPR)
//  - comparación de dos moléculas (¿son el mismo compuesto?)
(() => {
  'use strict';

  // valencia: enlaces que forma · ve: electrones de valencia · r: radio de la esfera · cov: radio covalente
  const ELEM = {
    H:  { nombre: 'Hidrógeno', valencia: 1, ve: 1, color: 0xf1f5f9, css: '#f1f5f9', r: 0.27, cov: 0.31 },
    C:  { nombre: 'Carbono',   valencia: 4, ve: 4, color: 0x4b5563, css: '#4b5563', r: 0.42, cov: 0.76 },
    N:  { nombre: 'Nitrógeno', valencia: 3, ve: 5, color: 0x3b5bfd, css: '#3b5bfd', r: 0.40, cov: 0.71 },
    O:  { nombre: 'Oxígeno',   valencia: 2, ve: 6, color: 0xef4444, css: '#ef4444', r: 0.40, cov: 0.66 },
    Cl: { nombre: 'Cloro',     valencia: 1, ve: 7, color: 0x22c55e, css: '#22c55e', r: 0.50, cov: 1.02 },
  };

  // smiles: C, N, O, Cl; "=" doble, "#" triple, "( )" ramas, números = cierre de anillo.
  // Los hidrógenos se agregan solos hasta completar la valencia.
  const COMPUESTOS = [
    { id: 'benceno', nombre: 'Benceno', formula: 'C₆H₆', smiles: 'C1=CC=CC=C1', organico: true,
      desarrollada: 'Anillo de 6 carbonos con 3 enlaces dobles alternados; cada carbono tiene un H',
      tipo: 'Hidrocarburo aromático',
      usos: 'Materia prima para fabricar plásticos, resinas, nylon, colorantes y detergentes.',
      ambiente: 'Es tóxico y cancerígeno; su uso y sus emisiones están muy controlados.' },
    { id: 'pentano', nombre: 'Pentano', formula: 'C₅H₁₂', smiles: 'CCCCC', organico: true,
      desarrollada: 'CH₃–CH₂–CH₂–CH₂–CH₃', tipo: 'Alcano (hidrocarburo saturado)',
      usos: 'Disolvente, componente de la gasolina y gas para inflar el unicel (poliestireno expandido).',
      ambiente: 'Se evapora con facilidad y contribuye a la formación de smog.' },
    { id: 'etanol', nombre: 'Etanol', formula: 'C₂H₆O', smiles: 'CCO', organico: true,
      desarrollada: 'CH₃–CH₂–OH', tipo: 'Alcohol (grupo –OH)',
      usos: 'Bebidas alcohólicas, desinfectante (alcohol al 70 %), disolvente y biocombustible mezclado con la gasolina.',
      ambiente: 'Se obtiene de la caña y el maíz: es un combustible renovable.' },
    { id: 'tetracloroetileno', nombre: 'Tetracloroetileno', formula: 'C₂Cl₄', smiles: 'ClC(Cl)=C(Cl)Cl', organico: true,
      desarrollada: 'Cl₂C=CCl₂', tipo: 'Hidrocarburo halogenado',
      usos: 'Disolvente para la limpieza en seco de ropa (tintorerías) y para desengrasar metales.',
      ambiente: 'Contamina suelos y aguas subterráneas y tarda mucho en degradarse.' },
    { id: 'agua', nombre: 'Agua', formula: 'H₂O', smiles: 'O', organico: false,
      desarrollada: 'H–O–H', tipo: 'Compuesto inorgánico (óxido de hidrógeno)',
      usos: 'Disolvente universal; en la industria se usa para enfriar, lavar y producir vapor y energía.',
      ambiente: 'Es indispensable para la vida; su contaminación afecta a todos los ecosistemas.' },
    { id: 'metanol', nombre: 'Metanol', formula: 'CH₄O', escrita: 'CH₃OH', smiles: 'CO', organico: true,
      desarrollada: 'CH₃–OH', tipo: 'Alcohol (grupo –OH)',
      usos: 'Disolvente, anticongelante, combustible y materia prima para fabricar formaldehído y plásticos.',
      ambiente: 'Es muy tóxico si se ingiere: puede causar ceguera.' },
    { id: 'acetona', nombre: 'Acetona', formula: 'C₃H₆O', smiles: 'CC(=O)C', organico: true,
      desarrollada: 'CH₃–CO–CH₃', tipo: 'Cetona (grupo C=O en medio de la cadena)',
      usos: 'Quitaesmalte y disolvente de pinturas, barnices y pegamentos; se usa para fabricar plásticos.',
      ambiente: 'Es inflamable y se evapora rápido; se degrada con facilidad en el ambiente.' },
    { id: 'heptano', nombre: 'Heptano', formula: 'C₇H₁₆', smiles: 'CCCCCCC', organico: true,
      desarrollada: 'CH₃–CH₂–CH₂–CH₂–CH₂–CH₂–CH₃', tipo: 'Alcano (hidrocarburo saturado)',
      usos: 'Sirve de referencia (octanaje 0) para medir la calidad de la gasolina; disolvente.',
      ambiente: 'Es un derivado del petróleo; al quemarse produce CO₂.' },
    { id: 'ciclohexano', nombre: 'Ciclohexano', formula: 'C₆H₁₂', smiles: 'C1CCCCC1', organico: true,
      desarrollada: 'Anillo de 6 grupos CH₂', tipo: 'Cicloalcano (hidrocarburo cíclico)',
      usos: 'Materia prima para fabricar nylon; disolvente en la industria.',
      ambiente: 'Es inflamable y se obtiene del petróleo.' },
    { id: 'co2', nombre: 'Dióxido de carbono', formula: 'CO₂', smiles: 'O=C=O', organico: false,
      desarrollada: 'O=C=O', tipo: 'Compuesto inorgánico (óxido de carbono)',
      usos: 'Bebidas gaseosas, extintores y hielo seco; las plantas lo usan en la fotosíntesis.',
      ambiente: 'Es el principal gas de efecto invernadero. Tiene carbono, pero se considera inorgánico.' },
    { id: 'amoniaco', nombre: 'Amoniaco', formula: 'NH₃', smiles: 'N', organico: false,
      desarrollada: 'H–N(–H)–H', tipo: 'Compuesto inorgánico',
      usos: 'Fabricación de fertilizantes, productos de limpieza y como refrigerante industrial.',
      ambiente: 'El exceso de fertilizantes con nitrógeno contamina ríos y lagos.' },
  ];

  // ---------------------------------------------------------------------------
  // Grafo
  // ---------------------------------------------------------------------------
  function parsear(smiles) {
    const atomos = [], enlaces = [], pila = [], anillos = {};
    let prev = null, orden = 1, i = 0;
    while (i < smiles.length) {
      const ch = smiles[i];
      if (ch === '(') { pila.push(prev); i++; continue; }
      if (ch === ')') { prev = pila.pop(); i++; continue; }
      if (ch === '=') { orden = 2; i++; continue; }
      if (ch === '#') { orden = 3; i++; continue; }
      if (/\d/.test(ch)) {
        if (anillos[ch]) { enlaces.push({ a: anillos[ch].at, b: prev, o: Math.max(orden, anillos[ch].o) }); delete anillos[ch]; }
        else anillos[ch] = { at: prev, o: orden };
        orden = 1; i++; continue;
      }
      const el = smiles.substr(i, 2) === 'Cl' ? 'Cl' : ch;
      i += el.length;
      const id = atomos.length;
      atomos.push({ el });
      if (prev !== null) enlaces.push({ a: prev, b: id, o: orden });
      orden = 1;
      prev = id;
    }
    const mol = { atomos, enlaces };
    const pesados = atomos.length;
    for (let k = 0; k < pesados; k++) {
      const faltan = libres(mol, k);
      for (let h = 0; h < faltan; h++) {
        mol.enlaces.push({ a: k, b: atomos.length, o: 1 });
        atomos.push({ el: 'H' });
      }
    }
    return mol;
  }

  const vecinos = (mol, i) => mol.enlaces.filter((e) => e.a === i || e.b === i).map((e) => [e.a === i ? e.b : e.a, e.o, e]);
  const usados = (mol, i) => mol.enlaces.reduce((s, e) => s + (e.a === i || e.b === i ? e.o : 0), 0);
  const libres = (mol, i) => ELEM[mol.atomos[i].el].valencia - usados(mol, i);
  const enlaceEntre = (mol, i, j) => mol.enlaces.find((e) => (e.a === i && e.b === j) || (e.a === j && e.b === i));

  function agregarAtomo(mol, el, padre) {
    const id = mol.atomos.length;
    const at = { el, x: 0, y: 0, z: 0 };
    if (padre !== undefined && padre !== null) {
      const p = mol.atomos[padre];
      const d = direccionLibre(mol, padre);
      const L = longitud(p.el, el, 1);
      at.x = (p.x || 0) + d[0] * L;
      at.y = (p.y || 0) + d[1] * L;
      at.z = (p.z || 0) + d[2] * L;
      mol.atomos.push(at);
      mol.enlaces.push({ a: padre, b: id, o: 1 });
    } else {
      mol.atomos.push(at);
    }
    return id;
  }

  // Quita un átomo; si la molécula queda partida, conserva el pedazo con más átomos que no son H.
  function quitarAtomo(mol, i) {
    const mapa = new Map();
    const atomos = [];
    mol.atomos.forEach((a, k) => { if (k !== i) { mapa.set(k, atomos.length); atomos.push(a); } });
    const enlaces = mol.enlaces.filter((e) => e.a !== i && e.b !== i).map((e) => ({ a: mapa.get(e.a), b: mapa.get(e.b), o: e.o }));
    const nuevo = { atomos, enlaces };
    const partes = componentes(nuevo);
    if (partes.length <= 1) return { mol: nuevo, partido: false };
    const peso = (p) => p.filter((k) => atomos[k].el !== 'H').length * 100 + p.length;
    partes.sort((p, q) => peso(q) - peso(p));
    const queda = new Set(partes[0]);
    const m2 = new Map();
    const at2 = [];
    atomos.forEach((a, k) => { if (queda.has(k)) { m2.set(k, at2.length); at2.push(a); } });
    return {
      mol: { atomos: at2, enlaces: enlaces.filter((e) => queda.has(e.a) && queda.has(e.b)).map((e) => ({ a: m2.get(e.a), b: m2.get(e.b), o: e.o })) },
      partido: true,
    };
  }

  function componentes(mol) {
    const visto = new Array(mol.atomos.length).fill(false), partes = [];
    for (let s = 0; s < mol.atomos.length; s++) {
      if (visto[s]) continue;
      const parte = [], pila = [s];
      visto[s] = true;
      while (pila.length) {
        const k = pila.pop();
        parte.push(k);
        for (const [j] of vecinos(mol, k)) if (!visto[j]) { visto[j] = true; pila.push(j); }
      }
      partes.push(parte);
    }
    return partes;
  }

  function cuenta(mol) {
    const c = {};
    for (const a of mol.atomos) c[a.el] = (c[a.el] || 0) + 1;
    return c;
  }

  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => (n === 1 ? '' : String(n).split('').map((d) => SUB[d]).join(''));
  // Orden: con carbono C, H y luego los demás; sin carbono N, H, O, Cl (NH₃, H₂O)
  function formulaDe(c) {
    const orden = c.C ? ['C', 'H', 'N', 'O', 'Cl'] : ['N', 'H', 'O', 'Cl'];
    return orden.filter((el) => c[el]).map((el) => el + sub(c[el])).join('');
  }

  // Huella para comparar moléculas: cada átomo se describe por su elemento y sus vecinos,
  // y se repite varias veces (algoritmo de Weisfeiler-Lehman).
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function huella(mol) {
    const n = mol.atomos.length;
    const ady = mol.atomos.map((_, i) => vecinos(mol, i));
    let lab = mol.atomos.map((a) => a.el);
    for (let it = 0; it < Math.min(n, 10); it++) {
      lab = lab.map((l, i) => hash(l + '|' + ady[i].map(([j, o]) => o + lab[j]).sort().join(',')));
    }
    return lab.slice().sort().join(';');
  }
  const mismaMolecula = (a, b) => a.atomos.length === b.atomos.length && a.enlaces.length === b.enlaces.length && huella(a) === huella(b);

  // ---------------------------------------------------------------------------
  // Geometría
  // ---------------------------------------------------------------------------
  function longitud(a, b, o) {
    const L = (ELEM[a].cov + ELEM[b].cov) * 1.3;
    return L * (o === 1 ? 1 : o === 2 ? 0.87 : 0.78);
  }

  // Dominios alrededor de un átomo = enlaces + enlaces que le faltan + pares libres
  function dominios(mol, i) {
    const el = mol.atomos[i].el, info = ELEM[el];
    const pares = (info.ve - info.valencia) / 2;
    return { total: vecinos(mol, i).length + Math.max(0, libres(mol, i)) + pares, pares };
  }
  function anguloIdeal(mol, i) {
    const { total, pares } = dominios(mol, i);
    if (total >= 4) return pares === 0 ? 109.47 : pares === 1 ? 107 : 104.5;
    if (total === 3) return 120;
    return 180;
  }

  const sub3 = (a, b) => [a.x - b.x, a.y - b.y, a.z - b.z];
  const norma = (v) => Math.hypot(v[0], v[1], v[2]) || 1e-9;
  const unit = (v) => { const n = norma(v); return [v[0] / n, v[1] / n, v[2] / n]; };
  const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // Dirección libre alrededor de un átomo: la más alejada de sus enlaces actuales
  const ESFERA = (() => {
    const pts = [], n = 96, g = Math.PI * (3 - Math.sqrt(5));
    for (let k = 0; k < n; k++) {
      const y = 1 - (k / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = g * k;
      pts.push([Math.cos(t) * r, y, Math.sin(t) * r]);
    }
    return pts;
  })();
  function direccionLibre(mol, i) {
    const p = mol.atomos[i];
    const dirs = vecinos(mol, i).map(([j]) => unit(sub3(mol.atomos[j], p)));
    // primer enlace: hacia un lado (de frente a la cámara inicial), para que el átomo nuevo se vea
    if (!dirs.length) { const t = (Math.random() - 0.5) * 0.8; return unit([Math.cos(t), Math.sin(t), 0.15]); }
    let mejor = null, mejorS = -Infinity;
    for (const c of ESFERA) {
      const s = Math.min(...dirs.map((d) => Math.acos(Math.max(-1, Math.min(1, punto(c, d)))))) + Math.random() * 0.02;
      if (s > mejorS) { mejorS = s; mejor = c; }
    }
    return mejor || ESFERA[Math.floor(Math.random() * ESFERA.length)];
  }

  // Restricciones: distancias que se deben respetar (enlaces y ángulos)
  function restricciones(mol) {
    const R = [], excl = new Set();
    const par = (i, j) => (i < j ? i + ',' + j : j + ',' + i);
    for (const e of mol.enlaces) {
      R.push([e.a, e.b, longitud(mol.atomos[e.a].el, mol.atomos[e.b].el, e.o), 0.9]);
      excl.add(par(e.a, e.b));
    }
    const planos = [];
    mol.atomos.forEach((at, k) => {
      const v = vecinos(mol, k);
      if (v.length < 2) return;
      const th = anguloIdeal(mol, k) * Math.PI / 180;
      for (let p = 0; p < v.length; p++) {
        for (let q = p + 1; q < v.length; q++) {
          const [i, oi] = v[p], [j, oj] = v[q];
          const Li = longitud(at.el, mol.atomos[i].el, oi), Lj = longitud(at.el, mol.atomos[j].el, oj);
          R.push([i, j, Math.sqrt(Li * Li + Lj * Lj - 2 * Li * Lj * Math.cos(th)), 0.5]);
          excl.add(par(i, j));
        }
      }
    });
    // enlaces dobles: los átomos unidos a los dos extremos quedan en un mismo plano
    for (const e of mol.enlaces) {
      if (e.o !== 2) continue;
      const nA = vecinos(mol, e.a).filter(([j]) => j !== e.b), nB = vecinos(mol, e.b).filter(([j]) => j !== e.a);
      if (!nA.length || !nB.length || dominios(mol, e.a).total !== 3 || dominios(mol, e.b).total !== 3) continue;
      planos.push({ e, nA: nA.map((x) => x[0]), nB: nB.map((x) => x[0]) });
      for (const [i] of nA) for (const [j] of nB) excl.add(par(i, j)); // su distancia ya la fija el plano
    }
    return { R, excl, planos, par };
  }

  // repulsion = false: solo enlaces, ángulos y planos (para el último ajuste y para medir el error)
  function relajar(mol, iter = 10, cache = null, repulsion = true) {
    const A = mol.atomos, n = A.length;
    if (n < 2) { if (n === 1) { A[0].x = 0; A[0].y = 0; A[0].z = 0; } return 0; }
    const { R, excl, planos, par } = cache || restricciones(mol);
    let mov = 0;
    const mover = (i, j, objetivo, k, cuenta = true) => {
      const a = A[i], b = A[j];
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const d = Math.hypot(dx, dy, dz) || 1e-6;
      const c = ((d - objetivo) / d) * 0.5 * k;
      a.x += dx * c; a.y += dy * c; a.z += dz * c;
      b.x -= dx * c; b.y -= dy * c; b.z -= dz * c;
      if (cuenta) mov += Math.abs(d - objetivo);
    };
    for (let it = 0; it < iter; it++) {
      for (const [i, j, d, k] of R) mover(i, j, d, k);
      for (const { e, nA, nB } of planos) {
        if (nA.length + nB.length < 3) continue; // con un solo vecino de cada lado no hay "mismo lado"
        const d = longitud(A[e.a].el, A[e.b].el, 2);
        const dist = (i, j) => norma(sub3(A[i], A[j]));
        // qué pares quedan del mismo lado (cis): se decide para todo el enlace a la vez
        const cis = new Set();
        if (nA.length === 2 && nB.length === 2) {
          const [i1, i2] = nA, [j1, j2] = nB;
          const pares = dist(i1, j1) + dist(i2, j2) <= dist(i1, j2) + dist(i2, j1) ? [[i1, j1], [i2, j2]] : [[i1, j2], [i2, j1]];
          for (const [i, j] of pares) cis.add(i + ',' + j);
        } else {
          const [uno, dos, invertido] = nA.length === 1 ? [nA[0], nB, false] : [nB[0], nA, true];
          const cerca = dist(uno, dos[0]) <= dist(uno, dos[1]) ? dos[0] : dos[1];
          cis.add(invertido ? cerca + ',' + uno : uno + ',' + cerca);
        }
        for (const i of nA) {
          for (const j of nB) {
            const LA = longitud(A[e.a].el, A[i].el, enlaceEntre(mol, e.a, i).o), LB = longitud(A[e.b].el, A[j].el, enlaceEntre(mol, e.b, j).o);
            const dx = d + 0.5 * (LA + LB);
            const dy = 0.866 * (cis.has(i + ',' + j) ? Math.abs(LA - LB) : LA + LB);
            mover(i, j, Math.hypot(dx, dy), 0.3);
          }
        }
      }
      // repulsión suave entre átomos no vecinos (estira las cadenas y escalona los H)
      for (let i = 0; repulsion && i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (excl.has(par(i, j))) continue;
          const hi = A[i].el === 'H', hj = A[j].el === 'H';
          const rmin = hi && hj ? 2.6 : hi || hj ? 3.0 : 4.9;
          const a = A[i], b = A[j];
          const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
          if (d < rmin) mover(i, j, rmin, 0.06, false);
        }
      }
    }
    // centrar
    let cx = 0, cy = 0, cz = 0;
    for (const a of A) { cx += a.x; cy += a.y; cz += a.z; }
    cx /= n; cy /= n; cz /= n;
    for (const a of A) { a.x -= cx; a.y -= cy; a.z -= cz; }
    return mov / iter;
  }

  // Molécula objetivo ya acomodada en 3D
  // Se prueba varias veces desde posiciones distintas y se queda la que mejor cumple enlaces y ángulos
  function construir(comp) {
    let mejor = null, mejorErr = Infinity;
    for (let intento = 0; intento < 6 && mejorErr > 0.3; intento++) {
      const mol = intentoConstruir(comp);
      const err = relajar(mol, 1, restricciones(mol), false);
      if (err < mejorErr) { mejorErr = err; mejor = mol; }
    }
    return mejor;
  }

  // Primer anillo de la molécula (lista de átomos en orden), o null si no tiene
  function buscarAnillo(mol) {
    for (const e of mol.enlaces) {
      const previo = new Map([[e.a, -1]]), cola = [e.a];
      while (cola.length) {
        const k = cola.shift();
        if (k === e.b) break;
        for (const [j, , f] of vecinos(mol, k)) {
          if (f === e || previo.has(j)) continue;
          previo.set(j, k);
          cola.push(j);
        }
      }
      if (!previo.has(e.b)) continue;
      const camino = [];
      for (let k = e.b; k !== -1; k = previo.get(k)) camino.push(k);
      if (camino.length >= 3) return camino;
    }
    return null;
  }

  function intentoConstruir(comp) {
    const mol = parsear(comp.smiles);
    // posiciones iniciales: crece desde el primer átomo, cada vecino en la dirección más libre
    const puesto = new Array(mol.atomos.length).fill(false);
    const cola = [];
    const anillo = buscarAnillo(mol);
    if (anillo) {
      // los átomos del anillo empiezan en un polígono regular
      const L = longitud(mol.atomos[anillo[0]].el, mol.atomos[anillo[1]].el, 1) * 0.94;
      const R = L / (2 * Math.sin(Math.PI / anillo.length));
      anillo.forEach((k, t) => {
        const a = (t / anillo.length) * Math.PI * 2;
        Object.assign(mol.atomos[k], { x: Math.cos(a) * R, y: Math.sin(a) * R, z: 0 });
        puesto[k] = true;
        cola.push(k);
      });
    } else {
      Object.assign(mol.atomos[0], { x: 0, y: 0, z: 0 });
      puesto[0] = true;
      cola.push(0);
    }
    while (cola.length) {
      const k = cola.shift();
      for (const [j, o] of vecinos(mol, k)) {
        if (puesto[j]) continue;
        const colocados = { atomos: mol.atomos, enlaces: mol.enlaces.filter((e) => puesto[e.a] && puesto[e.b]) };
        const d = direccionLibre(colocados, k);
        const L = longitud(mol.atomos[k].el, mol.atomos[j].el, o);
        const p = mol.atomos[k];
        Object.assign(mol.atomos[j], { x: p.x + d[0] * L + (Math.random() - 0.5) * 0.3, y: p.y + d[1] * L + (Math.random() - 0.5) * 0.3, z: p.z + d[2] * L + (Math.random() - 0.5) * 0.3 });
        puesto[j] = true;
        cola.push(j);
      }
    }
    // se aplana al inicio: así los anillos no se quedan torcidos; el ajuste les da su forma 3D
    for (const a of mol.atomos) a.z = a.z * 0.15 + (Math.random() - 0.5) * 0.2;
    const cache = restricciones(mol);
    for (let i = 0; i < 120; i++) relajar(mol, 10, cache);
    relajar(mol, 200, cache, false);
    return mol;
  }

  window.MOL = {
    ELEM, COMPUESTOS, parsear, construir, vecinos, usados, libres, enlaceEntre, agregarAtomo, quitarAtomo,
    componentes, cuenta, formulaDe, sub, huella, mismaMolecula, longitud, restricciones, relajar, dominios, intentoConstruir,
  };
})();
