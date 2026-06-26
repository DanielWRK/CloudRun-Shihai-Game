// Cambia la primera línea:
const socket = io({
    transports: ['websocket', 'polling'] // Asegura compatibilidad
});

const gridElement = document.getElementById('tablero');
const tuColorSpan = document.getElementById('tu-color');
const turnoSpan = document.getElementById('turno');
const overlay = document.getElementById('overlay');
const mensajeGanador = document.getElementById('mensaje-ganador');


socket.on('asignar_color', (color) => {
    tuColorSpan.innerText = color.toUpperCase();
    tuColorSpan.style.color = color === 'aqua' ? '#00ffff' : '#bf00ff';
});

socket.on('actualizar_tablero', ({ tablero, turnoActual, puntos }) => {
    gridElement.innerHTML = '';
    turnoSpan.innerText = turnoActual.toUpperCase();
    document.getElementById('p-aqua').innerText = puntos.aqua;
    document.getElementById('p-morado').innerText = puntos.morado;

    tablero.forEach((fila, y) => {
        fila.forEach((casilla, x) => {
            const div = document.createElement('div');
            div.className = 'cell';
            if (casilla.color) {
                div.classList.add(casilla.color);
                if (casilla.oscuro) div.classList.add('oscuro');
            }
            div.onclick = () => socket.emit('colocar_ficha', { x, y });
            gridElement.appendChild(div);
        });
    });
});

socket.on('fin_del_juego', ({ ganador, puntos }) => {
    overlay.style.display = 'flex';
    if (ganador === 'EMPATE') {
        mensajeGanador.innerText = "¡EMPATE!";
        mensajeGanador.style.color = "white";
    } else {
        mensajeGanador.innerText = `¡GANADOR: ${ganador}!`;
        mensajeGanador.style.color = ganador === 'AQUA' ? '#00ffff' : '#bf00ff';
    }
});

socket.on('juego_reiniciado', () => {
    overlay.style.display = 'none';
});

function reiniciar() {
    socket.emit('reiniciar_juego');
}

function solicitarAutoFill() {
    // Solo permitimos si el juego no ha terminado (opcional)
    if (overlay.style.display === 'none') {
        socket.emit('auto_fill');
    }
}
