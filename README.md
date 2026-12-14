# Atlas de Uralia

Abre **index.html** con un navegador moderno. El prototipo funciona en local sin instalar dependencias ni iniciar un servidor.

- Selecciona Mazmorra, Cueva o Híbrido. El mapa se regenera automáticamente 150 ms después del último ajuste.
- Para reproducir un mapa, conserva la semilla, el terreno, el tamaño, la densidad, la cantidad de puertas y la versión del generador. El dado genera otra semilla al instante.
- En la mazmorra, aumentar la densidad reduce el tamaño mínimo de las divisiones y favorece más salas. En la cueva aumenta el porcentaje inicial de suelo. El híbrido combina ambos cambios.
- El círculo verde marca la entrada y el rombo rojo la salida. Los cofres son marcadores de posibles recompensas. Las luces son decorativas.
- Activa "Ruta más corta" para ver el recorrido mínimo con desplazamientos horizontales y verticales. La distancia cuenta pasos entre casillas. El porcentaje de suelo mide las casillas transitables respecto al rectángulo completo.
- Pulsa + y arrastra para desplazarte. El porcentaje restablece la vista. Esc cierra la vista ampliada.
- "Exportar PNG" guarda el mapa completo con las capas visibles. La imagen no incluye la interfaz ni permite reanudar una partida.

## Puertas y llaves

- Activa **Puertas** y elige de 0 a 5 cierres. Empezarás con 3. Con 0 o con el interruptor apagado se recupera el mapa base. El interruptor recuerda la cantidad al volver a encenderlo.
- Las llaves son círculos numerados. Cada una abre el candado del mismo número y color. Los umbrales de madera permiten pasar sin llave. La capa **Llaves** oculta los iconos sin cambiar la solución.
- **Puerta final del jefe** reserva el último cierre para el jefe y marca la salida con una corona. Cuenta dentro del total. Es un marcador de diseño, sin combate.
- Si hay sitio para ambos, el cofre rosa y la llave T forman un objetivo opcional. Al ocultar los cofres se oculta también esa llave.
- **Ruta más corta** incluye los desvíos obligatorios para recoger llaves y puede volver por un tramo ya recorrido. Excluye el desvío opcional del tesoro.
- El generador puede cerrar pasos laterales para evitar atajos. Las cuevas emplean el mismo sistema de puertas, sin derrumbamientos.

## Motor

El generador de mazmorras divide el terreno mediante BSP. El de cuevas aplica cuatro iteraciones de autómatas celulares, descarta fragmentos pequeños y conecta las regiones restantes. En el híbrido se empieza en la parte construida y se termina en una caverna. Una búsqueda en anchura (BFS) verifica la conexión de todo el suelo y calcula la ruta.

El prototipo es independiente de AETHERION. Una segunda búsqueda en anchura registra la posición y las llaves recogidas. Se consideran desbloqueadas de forma permanente las puertas para las que se tiene llave. El prototipo calcula el recorrido y todavía no permite mover un personaje ni combatir. Las propuestas de ampliación se encuentran en ideas.txt.

## Comprobaciones opcionales

Con Node.js 20 o posterior, ejecuta `node pruebas.cjs` en esta carpeta para verificar 540 mapas base y 225 con puertas. Las pruebas incluyen conectividad, distancia, posición de los cofres y reproducción de semillas.
