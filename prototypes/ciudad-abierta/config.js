// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Da gusto recorrer a pie una ciudad 3D a escala real, en tercera persona?
// Date: 2027-01-01
// Cada valor ajustable del juego, con value, min, max y step. Distancias en metros, tiempos en segundos.
window.CONFIG = {
  seed: 1,
  escala: 0.7,                                                       // tamaño del personaje y de los coches; 1 = medida real
  velocidad_andar: { value: 1.45, min: 0.8, max: 3, step: 0.1 },      // m/s
  velocidad_correr: { value: 5, min: 3, max: 10, step: 0.2 },        // m/s
  aceleracion: { value: 9, min: 2, max: 30, step: 0.5 },             // m/s²
  giro: { value: 9, min: 2, max: 20, step: 0.5 },                    // rapidez con la que gira el cuerpo
  velocidad_nadar: { value: 1, min: 0.3, max: 3, step: 0.1 },         // m/s, a braza
  velocidad_crol: { value: 2, min: 0.6, max: 5, step: 0.1 },          // m/s, corriendo
  coche_cubre: { value: 0.5, min: 0.2, max: 1, step: 0.05 },         // parte del coche bajo el agua a la que se ahoga el motor
  salto: { value: 4.7, min: 2, max: 8, step: 0.1 },                  // m/s de impulso
  gravedad: { value: 18, min: 6, max: 30, step: 0.5 },               // m/s²
  camara_distancia: { value: 3.6, min: 1.8, max: 9, step: 0.1 },     // m detrás del personaje
  camara_altura: { value: 1.55, min: 1, max: 2.5, step: 0.05 },      // m, punto al que mira
  camara_hombro: { value: 0.38, min: -1, max: 1, step: 0.02 },       // m a la derecha
  campo_vision: { value: 58, min: 40, max: 90, step: 1 },            // grados
  coche_velocidad: { value: 125, min: 40, max: 250, step: 5 },       // km/h, punta
  coche_motor: { value: 7.2, min: 2, max: 20, step: 0.2 },           // m/s² al acelerar
  coche_freno: { value: 12, min: 4, max: 25, step: 0.5 },            // m/s² al frenar
  coche_gravedad: { value: 22, min: 8, max: 40, step: 1 },          // m/s²; más = menos tiempo en el aire tras un bache
  coche_giro: { value: 1, min: 0.4, max: 2, step: 0.05 },            // cuánto gira el volante
  coche_agarre: { value: 1, min: 0.4, max: 2, step: 0.05 },          // menos = derrapa más
  trafico: { value: 1, min: 0, max: 2, step: 0.1 },                  // cuántos coches circulan; 0 = ninguno
  tren_cada: { value: 10, min: 0, max: 60, step: 1 },                // minutos reales entre un AVE y el siguiente; 0 = ninguno
  tren_velocidad: { value: 300, min: 60, max: 350, step: 10 },       // km/h; la máxima de esa vía es 300
  campo_vision_primera: { value: 72, min: 50, max: 100, step: 1 },   // grados, en primera persona
  camara_coche: { value: 6.2, min: 4, max: 14, step: 0.2 },          // m detrás del coche
  minutos_por_segundo: { value: 1, min: 0, max: 30, step: 0.5 },     // minutos del juego que pasan en cada segundo real
  agarre_lluvia: { value: 0.86, min: 0.3, max: 1, step: 0.02 },      // del coche; 1 = como en seco
  agarre_hielo: { value: 0.78, min: 0.3, max: 1, step: 0.02 },
  agarre_nieve: { value: 0.66, min: 0.3, max: 1, step: 0.02 },
  sensibilidad: { value: 1, min: 0.2, max: 3, step: 0.1 },
  niebla: { value: 1, min: 0.1, max: 5, step: 0.1 },                 // densidad de la bruma
  desenfoque: { value: 1, min: 0, max: 2, step: 0.1 },               // de movimiento, con la velocidad
  vibracion: { value: 1, min: 0, max: 3, step: 0.1 },                // de la cámara
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
};
