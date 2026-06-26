# 🎲 Documentación del Proyecto: SHIHAI (8x8)

Este proyecto es un juego de estrategia en tiempo real basado en la consolidación de bloques, desarrollado con **Node.js** y **Socket.io**.

# 📖 Documentación Técnica: Sistema Shihai

Este documento detalla la arquitectura, el propósito de los archivos, las variables de estado y la lógica algorítmica del juego Shihai desarrollado con Node.js y Socket.io.

---

## 1. Arquitectura de Archivos

| Archivo | Propósito |
| :--- | :--- |
| `package.json` | Configuración del proyecto y manifiesto de dependencias (`express`, `socket.io`). |
| `server.js` | **Servidor (Backend)**: Contiene la lógica del juego, el estado del tablero y el motor de reglas. |
| `public/index.html` | **Interfaz (Frontend)**: Define la estructura del tablero (Grid) y los estilos visuales (CSS). |
| `public/script.js` | **Controlador (Client-side)**: Gestiona la interacción del usuario y la actualización visual en tiempo real. |

---

## 2. Servidor (`server.js`)

### Variables de Estado Global
*   **`tablero`**: Matriz de 8x8 que almacena objetos `{ color: string, oscuro: boolean }`. Representa el estado físico del juego.
*   **`jugadores`**: Objeto que mapea los `socket.id` con el color asignado (`aqua` o `morado`). Limita el acceso a máximo 2 jugadores activos.
*   **`turnoActual`**: String (`'aqua'` o `'morado'`) que determina qué cliente tiene permiso para emitir jugadas.
*   **`puntos`**: Objeto acumulador de bloques consolidados por color.
*   **`modoSimultaneo`**: Switch booleano para habilitar/deshabilitar la validación de turnos (Punto 3 del requerimiento).

### Funciones y Lógica
*   **`buscarBloque(startX, startY, color)`**: 
    *   **Tipo**: Algoritmo de Búsqueda en Anchura (BFS).
    *   **Función**: Recorre el tablero desde el punto de origen en 4 direcciones.
    *   **Filtro**: Solo conecta celdas si `casilla.color === color` y `casilla.oscuro === false`.
    *   Llama a buscarBloque. Si el resultado es ≥ 4, marca las fichas como oscuro y suma al puntaje el número total de fichas en ese bloque (ej: un bloque de 6 otorga 6 puntos)
*   **`io.on('connection')`**: Gestiona el apretón de manos inicial y asigna roles (Jugador 1, Jugador 2 o Espectador).
*   **`socket.on('colocar_ficha')`**: 
    *   Valida la posición y el turno.
    *   Ejecuta la actualización del tablero.
    *   Dispara la lógica de consolidación si `bloqueEncontrado.length >= 4`.

---

## 3. Cliente (`public/script.js`)

### Variables y Referencias DOM
*   **`socket`**: Instancia de conexión bidireccional con el servidor.
*   **`gridElement`**: Referencia al contenedor HTML `<div id="tablero">`.
*   **`tuColorSpan` / `turnoSpan`**: Elementos de texto para feedback de UI.

### Controladores de Eventos
*   **`socket.on('asignar_color')`**: Configura la identidad del jugador local.
*   **`socket.on('actualizar_tablero')`**: 
    *   **Función de Renderizado**: Recibe el estado completo del servidor.
    *   **Lógica**: Limpia el DOM y reconstruye las 64 casillas.
    *   **Inyección de Estilos**: Asigna clases `.oscuro` según el estado booleano de la celda para cambiar el tono visual.

---

## 4. Definición de Estados de Celda (Matriz)

Cada celda en el sistema se define por la siguiente interfaz técnica:

| Propiedad | Tipo | Descripción |
| :--- | :--- | :--- |
| `color` | `null` \| `string` | `null` si está vacía, `'aqua'` o `'morado'` si está ocupada. |
| `oscuro` | `boolean` | `true` si la ficha forma parte de un bloque consolidado. Una vez en `true`, es ignorada por el algoritmo de búsqueda. |

---

## 5. Lógica de Consolidación (Regla de Oro)

El sistema garantiza el cumplimiento de la regla "Las fichas oscuras no vuelven a sumarse" mediante el **Algoritmo de Exclusión en el Servidor**:

1. El servidor recibe una ficha en `(x, y)`.
2. El algoritmo BFS busca vecinos.
3. El condicional `if (!casilla.oscuro)` dentro del bucle de búsqueda actúa como una barrera lógica.
4. Si se consolida un bloque, esas fichas se marcan permanentemente como `oscuro: true`.
5. En el siguiente turno, el BFS "verá" esas fichas pero las saltará, cumpliendo la regla de que el bloque queda sellado.

---

## 6. Configuración de Turnos (Modo Simultáneo)

Para modificar la experiencia de juego según el Paso 3 del requerimiento:

*   **Ubicación**: `server.js` -> Variable `modoSimultaneo`.
*   **Efecto**: Si es `true`, el servidor omite la línea `if (jugador.color !== turnoActual) return;`.
*   **Resultado**: Se habilita el modo "Competencia de Velocidad", donde el servidor procesa los clics en el orden exacto de llegada de los paquetes TCP.


## 1. Instrucciones de Instalación y Uso

### Pruebas Locales (Misma PC)
1.  **Requisitos:** Tener instalado [Node.js](https://nodejs.org/).
2.  **Instalación:**
    *   Crea una carpeta para el proyecto.
    *   Copia los archivos `server.js`, `package.json` y la carpeta `public`.
    *   Abre una terminal en esa carpeta y ejecuta:
        ```bash
        npm install
        ```
3.  **Ejecución:**
    *   En la terminal, ejecuta:
        ```bash
        node server.js
        ```
    *   Abre tu navegador en `http://localhost:3000`.
    *   Abre una **segunda ventana** (o modo incógnito) para simular al segundo jugador.

### Compartir con otro dispositivo (Misma Red Wi-Fi)
1.  En tu PC, abre la terminal y escribe `ipconfig` (Windows) o `ifconfig` (Mac/Linux).
2.  Busca tu **IPv4 local** (ejemplo: `192.168.1.15`).
3.  En tu celular o tablet conectada al mismo Wi-Fi, abre el navegador y entra a:
    `http://192.168.1.15:3000` (usa tu IP real).

---

## 2. Paso 3: Activación de Turnos Simultáneos

El código original está preparado para el cambio. Para pasar de "Turnos Tradicionales" a "Turnos Simultáneos (quien coloca la ficha antes se queda con el bloque)", sigue estos pasos:

1.  Abre el archivo `server.js`.
2.  Localiza la variable `modoSimultaneo` (línea 17 aprox.).
3.  Cambia su valor de `false` a `true`:

```javascript
// server.js
let modoSimultaneo = true; // <--- Cambia esto

