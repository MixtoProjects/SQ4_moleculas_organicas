# Moléculas en 3D · compuestos orgánicos e inorgánicos

Página independiente: no depende de ningún otro archivo ni necesita internet, porque incluye su propia copia de Three.js. Se puede copiar esta carpeta sola a una memoria USB, a un servidor, a GitHub Pages o a una plataforma educativa.

## Cómo abrirla

Haz doble clic en `index.html`.

## Compuestos

Los de la hoja de trabajo: benceno, pentano, etanol, tetracloroetileno, agua, metanol, acetona, heptano y ciclohexano. Además, el dióxido de carbono y el amoniaco, para comparar orgánicos con inorgánicos.

## Dos formas de resolver

### Armar la molécula

Se muestra el nombre y la fórmula (por ejemplo, *Etanol C₂H₆O*). El alumno arma la molécula en 3D:

- **Agregar:** elige un elemento (C, H, O, N, Cl) y toca un átomo para unirle uno nuevo. El primer átomo se pone tocando el visor.
- **Tocar un enlace** lo cambia de simple a doble, a triple y de nuevo a simple.
- **Unir:** toca dos átomos para unirlos. Sirve para cerrar anillos, como el del benceno o el ciclohexano.
- **Borrar:** quita un átomo o un enlace.
- **Completar con H:** llena con hidrógenos los enlaces que faltan.

No deja hacer uniones imposibles: por ejemplo, un quinto enlace en un carbono o un enlace doble con un hidrógeno. La molécula se acomoda sola con sus ángulos reales: 109.5° en los carbonos con enlaces simples, 120° en los dobles y anillos planos en el benceno.

**Comprobar** revisa que todos los átomos tengan sus enlaces completos y que la fórmula coincida. También revisa que los átomos estén unidos como en el compuesto pedido. Si el alumno arma un isómero (por ejemplo, el éter dimetílico en lugar del etanol, que también es C₂H₆O), lo indica.

### Escribir la fórmula

Se muestra solo la molécula en 3D, con el nombre "Molécula 1, 2, 3…" en orden revuelto para no dar pistas. El alumno:

1. cuenta los átomos de cada elemento (la fórmula se va escribiendo sola: C₃H₆O),
2. elige el nombre del compuesto,
3. indica si es orgánico o inorgánico.

### Al resolver

Aparece una ficha con la fórmula molecular, la fórmula desarrollada, el tipo de compuesto, sus usos en la industria y su efecto en el ambiente.

## Visor 3D

Se gira arrastrando y se acerca con la rueda del mouse o con dos dedos. Tiene opciones para que gire sola y para mostrar u ocultar los símbolos. Colores: C gris, H blanco, O rojo, N azul, Cl verde.

## Archivos

```
index.html                     estructura de la página
css/styles.css                 diseño (paleta: #233c7b, #142037, #3758f9, #f6a62e)
js/modelo.js                   compuestos, reglas de enlace, geometría 3D y comparación de moléculas
js/app.js                      visor 3D, armado, respuestas y fichas
js/vendor/                     Three.js r147 (licencia MIT, ver LICENSE-three.txt)
fonts/                         fuente Lato (licencia SIL Open Font License)
```

Para agregar un compuesto, añádelo a la lista `COMPUESTOS` de `js/modelo.js`. Su estructura se escribe en una notación corta: `CCO` es el etanol, `CC(=O)C` la acetona y `C1=CC=CC=C1` el benceno. Los hidrógenos se agregan solos.
