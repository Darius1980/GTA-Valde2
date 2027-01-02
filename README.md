# GTA Valde 2

Juego en 3D de mundo abierto en Val de Santa María (Zamora), a escala real. Se anda, se corre y se conduce.

## Jugar
Descarga el repositorio y abre `index.html` con doble clic. No hay que instalar nada.

- **W A S D** andar o conducir, **Mayús** correr, **Espacio** saltar o freno de mano, **ratón** mirar
- **E** subir o bajar del coche, **V** primera o tercera persona, **T** adelantar la hora, **C** cambiar el clima, **G** calidad gráfica, **B** avisar de un problema, **P** pausa

## Hora y clima
Cada segundo es un minuto: un día dura 24 minutos. Empieza a las 10:00 de la fecha de hoy, y el sol sale y se pone a la hora real del pueblo.
El clima cambia solo según el mes: lluvia, niebla, heladas y alguna nevada en invierno; sol y tormentas en verano. La tabla está al principio de `clima.js`
y la velocidad del reloj en `config.js` (`minutos_por_segundo`). Para probar: `index.html?clima=nieve&hora=3&fecha=2027-07-15`.

## Versiones
El juego enseña su versión y avisa cuando la web tiene otra. Cada cambio que note quien juega añade una entrada arriba en
`prototypes/ciudad-abierta/novedades.js`, en el mismo commit: el número siguiente (1.7, 1.8…), la fecha, un título y frases cortas.

## Avisos de problemas
Con **B**, la bandera del móvil o el menú de pausa se envía un aviso con categoría, texto, captura y posición. `avisos.js` es la ventana y
`avisos.php` lo guarda en la web, en `avisos_datos/`, que no es público. Para revisarlos hace falta la clave, que no está aquí:
`AVISOS_CLAVE=… python3 prototypes/ciudad-abierta/fuentes/avisos.py bajar carpeta`.

## El AVE
Pasa por la vía del norte, de Puebla de Sanabria a Zamora, a 300 km/h. El primero, al minuto de empezar a jugar; después, cada 10 minutos reales.
Se ajusta en `config.js` (`tren_cada` y `tren_velocidad`). Para verlo enseguida: `index.html?tren=35` (segundos hasta que pasa junto al pueblo; menos de 34 no da tiempo a que llegue).

## El sonido
`motor_sonido.js` calcula los motores (gasolina, gasóleo, camión y tractor) y la caja de cambios; `sonidos_grabados.js` son grabaciones CC0
(pisadas, puertas, lluvia, pájaros…), que genera `fuentes/sonidos.py`; `sonido.js` decide qué suena, cuánto y por qué lado.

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
Sonidos: Kenney, OpenGameArt y Freesound (CC0).
Estos créditos deben seguir visibles en la pantalla de inicio.
