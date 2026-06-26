# Usa una imagen liviana de Node.js
FROM node:18-slim

# Crea el directorio de la app
WORKDIR /usr/src/app

# Copia los archivos de dependencias
COPY package*.json ./

# Instala las dependencias
RUN npm install --production

# Copia el resto del código
COPY . .

# Expone el puerto (informativo)
EXPOSE 8080

# Comando para iniciar
CMD [ "node", "server.js" ]
