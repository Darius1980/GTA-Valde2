# GTA Valde 2

Juego en 3D de mundo abierto en Val de Santa María (Zamora), a escala real. Se anda, se corre y se conduce.

## Jugar
Descarga el repositorio y abre `index.html` con doble clic. No hay que instalar nada.

- **W A S D** andar o conducir, **Mayús** correr, **Espacio** saltar o freno de mano, **ratón** mirar
- **E** subir o bajar del coche, **V** primera o tercera persona, **T** hora del día, **G** calidad gráfica, **P** pausa

## Cambiar el pueblo
Abre `prototypes/ciudad-abierta/editor.html`. Es un plano para mover, añadir y quitar piezas y cambiar el relieve.
Lo que cambies se guarda en tu navegador. Para subirlo aquí, pulsa «Guardar en archivo» y sustituye `cambios.js`.

## Dónde está cada cosa
| Carpeta o archivo | Qué hay |
|---|---|
| `prototypes/ciudad-abierta/` | El juego |
| `…/val_santa_maria*.js` | Datos del pueblo. No se editan a mano ni se reordenan: los cambios del plano dependen de su orden |
| `…/cambios.js` | Los cambios hechos en el plano |
| `…/fuentes/` | Datos originales y los programas que los convierten |
| `design/game-brief.md` | Qué es el juego y qué se ha pedido |

## Créditos
Calles: © colaboradores de OpenStreetMap (ODbL). Edificios: Dirección General del Catastro.
Relieve, LiDAR y ortofoto PNOA: © Instituto Geográfico Nacional (CC BY 4.0). Motor 3D: three.js (MIT).
Estos créditos deben seguir visibles en la pantalla de inicio.
