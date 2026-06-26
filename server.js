const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

// Configuración de Socket.io optimizada para Cloud Run
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    },
    // Cloud Run puede tener problemas con Polling largo, forzamos WebSockets si es posible
    transports: ['websocket', 'polling'] 
});

app.use(express.static(path.join(__dirname, 'public')));

// --- LÓGICA DEL JUEGO (Tablero, buscarBloque, etc. permanece igual) ---
let tablero = Array(8).fill(null).map(() => Array(8).fill(null).map(() => ({ color: null, oscuro: false })));
let jugadores = {}; 
let turnoActual = 'aqua'; 
let puntos = { aqua: 0, morado: 0 };
let modoSimultaneo = false;

io.on('connection', (socket) => {
    // Asignación de colores
    if (Object.keys(jugadores).length === 0) {
        jugadores[socket.id] = { color: 'aqua' };
        socket.emit('asignar_color', 'aqua');
    } else if (Object.keys(jugadores).length === 1) {
        jugadores[socket.id] = { color: 'morado' };
        socket.emit('asignar_color', 'morado');
    }

    socket.emit('actualizar_tablero', { tablero, turnoActual, puntos });

    socket.on('colocar_ficha', ({ x, y }) => {
        const jugador = jugadores[socket.id];
        if (!jugador || (!modoSimultaneo && jugador.color !== turnoActual)) return;
        if (tablero[y][x].color !== null) return;

        tablero[y][x].color = jugador.color;
        const bloque = buscarBloque(x, y, jugador.color);

        if (bloque.length >= 4) {
            bloque.forEach(f => tablero[f.y][f.x].oscuro = true);
            puntos[jugador.color] += bloque.length; // REGLA CORREGIDA: Suma tamaño del bloque
        }

        if (!modoSimultaneo) turnoActual = turnoActual === 'aqua' ? 'morado' : 'aqua';
        io.emit('actualizar_tablero', { tablero, turnoActual, puntos });

        // Detección de Victoria
        if (tablero.every(f => f.every(c => c.color !== null))) {
            const ganador = puntos.aqua > puntos.morado ? 'AQUA' : (puntos.morado > puntos.aqua ? 'MORADO' : 'EMPATE');
            io.emit('fin_del_juego', { ganador, puntos });
        }
    });

    socket.on('auto_fill', () => { /* Lógica de auto_fill igual a la anterior */ });
    socket.on('reiniciar_juego', () => { /* Lógica de reinicio igual a la anterior */ });
    socket.on('disconnect', () => delete jugadores[socket.id]);
});

// FUNCIÓN buscarBloque (igual)
function buscarBloque(startX, startY, color) { /* ... lógica BFS ... */ return []; }

// --- CAMBIO PARA CLOUD RUN ---
// Cloud Run requiere escuchar en 0.0.0.0 y en el puerto que asigne la plataforma
const PORT = process.env.PORT || 8080; 
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Shihai desplegado con éxito en puerto ${PORT}`);
});
