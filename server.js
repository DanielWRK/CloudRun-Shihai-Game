const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// ESTADO DEL JUEGO
let tablero = Array(8).fill(null).map(() => Array(8).fill(null).map(() => ({ color: null, oscuro: false })));
let jugadores = {}; // socket.id -> { color, listo }
let turnoActual = 'aqua'; 
let puntos = { aqua: 0, morado: 0 };
let modoSimultaneo = true; // PREPARADO PARA EL PUNTO 3

io.on('connection', (socket) => {
    console.log('Usuario conectado:', socket.id);

    // Asignar color al jugador
    if (Object.keys(jugadores).length === 0) {
        jugadores[socket.id] = { color: 'aqua' };
        socket.emit('asignar_color', 'aqua');
    } else if (Object.keys(jugadores).length === 1) {
        jugadores[socket.id] = { color: 'morado' };
        socket.emit('asignar_color', 'morado');
    } else {
        socket.emit('asignar_color', 'espectador');
    }

    socket.emit('actualizar_tablero', { tablero, turnoActual, puntos });

    socket.on('colocar_ficha', ({ x, y }) => {
        const jugador = jugadores[socket.id];
        if (!jugador) return;

        // Validar turno (Si modoSimultaneo es true, ignoramos la validación de turnoActual)
        if (!modoSimultaneo && jugador.color !== turnoActual) return;
        if (tablero[y][x].color !== null) return;

        // 1. Colocar ficha
        tablero[y][x].color = jugador.color;

        // 2. Algoritmo Flood Fill (Búsqueda de bloques)
        const bloqueEncontrado = buscarBloque(x, y, jugador.color);

        if (bloqueEncontrado.length >= 4) {
            // Marcamos todas las fichas del grupo como oscuras
            bloqueEncontrado.forEach(f => {
                tablero[f.y][f.x].oscuro = true;
            });

            // --- CORRECCIÓN AQUÍ ---
            // En lugar de sumar 1 punto por grupo, sumamos la cantidad de fichas consolidadas
            puntos[jugador.color] += bloqueEncontrado.length; 
            // -----------------------

            console.log(`¡Consolidación! Jugador ${jugador.color} gana ${bloqueEncontrado.length} puntos.`);
        }

        // 3. Cambiar turno
        if (!modoSimultaneo) {
            turnoActual = turnoActual === 'aqua' ? 'morado' : 'aqua';
        }

        io.emit('actualizar_tablero', { tablero, turnoActual, puntos });

        let estaLleno = tablero.every(fila => fila.every(casilla => casilla.color !== null));
        
        if (estaLleno) {
            let ganador = puntos.aqua > puntos.morado ? 'AQUA' : (puntos.morado > puntos.aqua ? 'MORADO' : 'EMPATE');
            io.emit('fin_del_juego', { ganador, puntos });
        }
    });

    socket.on('disconnect', () => {
        delete jugadores[socket.id];
    });

    socket.on('reiniciar_juego', () => {
    // Resetear todas las variables
    tablero = Array(8).fill(null).map(() => Array(8).fill(null).map(() => ({ color: null, oscuro: false })));
    puntos = { aqua: 0, morado: 0 };
    turnoActual = 'aqua';
    
    // Notificar a todos
    io.emit('actualizar_tablero', { tablero, turnoActual, puntos });
    io.emit('juego_reiniciado');
    });

    // --- Evento de Auto-Llenado en server.js ---
    socket.on('auto_fill', () => {
        // Recorremos todo el tablero
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                // Solo llenamos si la casilla está vacía
                if (tablero[y][x].color === null) {
                    // Elegimos color al azar 50/50
                    const colorAzar = Math.random() > 0.5 ? 'aqua' : 'morado';
                    
                    // Colocamos la ficha
                    tablero[y][x].color = colorAzar;

                    // Ejecutamos la lógica de bloques para esta ficha
                    const bloque = buscarBloque(x, y, colorAzar);
                    if (bloque.length >= 4) {
                        bloque.forEach(f => {
                            tablero[f.y][f.x].oscuro = true;
                        });
                        puntos[colorAzar] += bloque.length;
                    }
                }
            }
        }

        // Actualizamos a todos los clientes
        io.emit('actualizar_tablero', { tablero, turnoActual, puntos });

        // Forzar la victoria ya que el tablero estará lleno
        const ganador = puntos.aqua > puntos.morado ? 'AQUA' : (puntos.morado > puntos.aqua ? 'MORADO' : 'EMPATE');
        io.emit('fin_del_juego', { ganador, puntos });
    });


});

function buscarBloque(startX, startY, color) {
    let conectados = [];
    let visitados = new Set();
    let cola = [{ x: startX, y: startY }];

    while (cola.length > 0) {
        let { x, y } = cola.shift();
        let key = `${x},${y}`;

        if (x < 0 || x >= 8 || y < 0 || y >= 8) continue;
        if (visitados.has(key)) continue;
        
        const casilla = tablero[y][x];
        // Solo contamos fichas del mismo color que NO sean oscuras
        if (casilla.color === color && !casilla.oscuro) {
            visitados.add(key);
            conectados.push({ x, y });

            // 4 Direcciones (No diagonales)
            cola.push({ x: x + 1, y });
            cola.push({ x: x - 1, y });
            cola.push({ x, y: y + 1 });
            cola.push({ x, y: y - 1 });
        }
    }
    return conectados;
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));
