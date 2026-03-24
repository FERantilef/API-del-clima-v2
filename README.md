# API Clima Fácil (Open-Meteo)

Proyecto básico para principiantes:
- Interfaz simple con Bootstrap
- Consulta de ciudad por nombre
- Uso de Open-Meteo (no requiere API key)
- Caché local con `localStorage` 10 minutos
- Manejo de errores amigable
- Seguridad: no almacenamiento de datos privados ni claves en el código

## Archivos
- `index.html`: estructura y UI
- `styles.css`: estilo leve y limpio
- `script.js`: lógica de búsqueda, cache y presentación

## Uso Frontend
1. Abre `index.html` en tu navegador.
2. Escribe una ciudad (ej. `Madrid` o `Buenos Aires`).
3. Presiona `Buscar clima`.
4. El resultado mostrará temperatura, viento, humedad y nubosidad.
5. Si la ciudad no es la que buscabas usa siempre el formato "ciudad [de] Pais"

## API Backend Express
1. Abre una terminal en la carpeta del proyecto.
2. Ejecuta `npm install`.
3. Ejecuta `npm start`.
4. Abre en el navegador `http://localhost:3000/health` para verificar.
5. Consulta el endpoint:
   - `http://localhost:3000/api/weather?city=Madrid`

### Ejemplo usando curl
```bash
curl "http://localhost:3000/api/weather?city=Buenos%20Aires"
```

## Notas
- La API de geocodificación y clima es pública y gratuita.
- Si el servidor de Open-Meteo no responde, muestra un error en pantalla.
- Caché solo se usa para mismos nombres de ciudad en un lapso de 10 min.
