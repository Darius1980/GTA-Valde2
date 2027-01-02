# Game Brief: Ciudad abierta *(guessed)*

## In your words
Vamos a hacer un juego estilo GTA, en principio una persona a escala del juego que pueda andar y moverse por el juego, calles, carreteras, árboles texturas y demás, primero con un mapa genérico, luego ya te indicaré de donde sacamos los relieves, los edificios y demás.

After play: Está muy guay, funciona muy bien, vamos a hacer que pueda subirse a coches. Y conducirlos, claro.
After play: Va bien lo único le daría más giro, gira poco al mover el volante. Las piernas del conductor sobresale del coche. Poder tener una vista en primera persona.
After play: Vale, luego ya haremos ajustes de jugabilidad. Vamos a mejorar la calidad. Vamos a añadir usar estas mejoras, utiliza las que creas más convenientes. (Lista de siete grupos: interiores, paisajes, mar, ciudades, velocidad, personajes y espacio.)
After play: Vale, ahora vamos a tirar de openstreetmap para las calles, el catastro para las casas, ortofotos detalladas para ver que parte es calle, monte, arboleda, etc... e IGN (instituto geográfico nacional) y lo que se te ocurra para hacer en 3D el pueblo de Val de Santa María (Zamora). Te mando capturas de panoramas de sus calles.
After play: Está muy muy bien pero hay cosas que no están en el pueblo. la mayoría son muros o historias así. ¿Podríamos hacer un plan donde aparezcan los elementos que ya están creados y yo pueda moverlos añadir más, quitar aquellos que ya no existen, generar relieve bajarlo en otros y así?
After play: Te voy a pasar más imágenes del pueblo para que vayas adaptando casas.
After play: revisar manos en el volante en vista primera persona.

**Pitch:** Recorre a pie o en coche, en tercera persona, el pueblo de Val de Santa María (Zamora) en 3D a escala real.

**Genre:** mundo abierto en tercera persona

**Controls:** W A S D o flechas para andar, Mayús correr, Espacio saltar, ratón mirar, rueda acercar, P pausa, M silenciar, E subir o bajar del coche, V primera o tercera persona, T hora del día, G calidad gráfica; en coche: W acelerar, S frenar y marcha atrás, Espacio freno de mano, H claxon *(guessed)*

**Question:** ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?

**Hooks:** el mapa se puede cambiar por otro (relieve, calles y edificios) sin tocar el juego *(inferred (strong))*

**Intent:** no goal to reach *(provisional)*

## Look and references
- Look: el pueblo real: mampostería parda, teja, uralita, encalados con zócalo, tapias de piedra seca, hierba seca y encinas; medidas reales, en metros. La ciudad inventada sigue en index.html?mapa=ciudad
- References: GTA (ciudad abierta y cámara detrás del personaje)
- View: 3D · Camera: tercera persona, detrás del hombro derecho *(guessed)*

## First minute
El personaje está en la plaza, delante de la iglesia. Al andar ves la fuente, los corrales y las casas de piedra; las placas, el nombre de la calle y el minimapa con la ortofoto te sitúan. *(guessed)*

## Challenge
Ninguno todavía: esta primera versión es solo moverse por el mapa. *(inferred (strong))*

## Core loop
- Eliges hacia dónde ir, andas, corres o saltas, y descubres otra calle.

## Goal & fail state
- Sin meta ni derrota por ahora: la sesión está completa cuando has recorrido el pueblo y sus caminos. *(provisional)*

## Features
- [x] Persona de 1,78 m que anda, corre y salta
- [x] Calles y carreteras con aceras, pasos de peatones y cruces
- [x] Relieve con una carretera que sube a un mirador
- [x] Edificios, árboles, farolas, bancos y coches aparcados, con texturas
- [x] Choques con edificios, árboles y coches
- [x] Mapa genérico separado del juego
- [x] Subirse a cualquier coche aparcado, conducirlo y bajarse
- [x] Vista en primera persona, a pie y en coche
- [x] Luz de película: oclusión, rayos de luz, brillos, destello del sol y color
- [x] Cielo con mañana, tarde, atardecer y noche; farolas, faros, estrellas
- [x] Habitación calculada detrás de cada ventana y materiales con relieve
- [x] Sierra erosionada con roca, hierba y nieve, bosques y niebla en los valles
- [x] Playa y mar con olas, espuma y luz en el fondo
- [x] Velocidad: desenfoque, vibración, plano que se abre, humo, marcas y estelas
- [x] Tres niveles de calidad, con bajada automática si el equipo no llega
- [x] Val de Santa María: relieve del IGN, calles de OpenStreetMap, 263 edificios del Catastro, árboles medidos con LiDAR y suelo de la ortofoto
- [x] Las horas pasan solas (1 segundo = 1 minuto) y el clima cambia según el mes: lluvia, niebla, heladas, nieve y tormentas
- [x] Plano editable (editor.html): mover, añadir y quitar piezas, relieve y suelo; los cambios van en cambios.js o en el navegador
- [x] Casas y calles adaptadas a las capturas de Darío (capturas.js): fachadas, tapias, plaza en alto, señales, carretera; encima van los cambios del plano
- [x] Manos que agarran el volante

## Keep
-

## Avoid
- Nombres, personajes, logotipos y mapas de GTA *(guessed)*

## Out of scope
- Peatones, tráfico, misiones, interiores y guardado: add it as a feature

## Build order
1. Andar por el mapa genérico.
2. Subirse a los coches y conducir.
3. Calidad gráfica.
4. Val de Santa María con datos reales.
5. Plano para corregir el pueblo a mano.
6. Ajustes de jugabilidad.
