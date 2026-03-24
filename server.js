import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';

// API de clima backend simple + seguro para principiantes.
// - /api/weather?city=<nombre>
// - cache en memoria con TTL 10 m
// - evita exponer claves y evita CORS para frontend local
// - mensajes claros de error

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const cache = new Map();
const CACHE_TTL = 1000 * 60 * 10; // 10 minutos

function setCache(city, value) {
  cache.set(city.toLowerCase(), { value, expiresAt: Date.now() + CACHE_TTL });
}

function getCache(city) {
  const entry = cache.get(city.toLowerCase());
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(city.toLowerCase());
    return null;
  }
  return entry.value;
}

function sanitizeCity(city) {
  // Solo caracteres básicos permitidos, para evitar inyecciones de URL
  return city.replace(/[^a-zA-Z0-9\s\-\,\.]/g, '').trim();
}

app.get('/api/weather', async (req, res) => {
  try {
    const rawCity = String(req.query.city || '').trim();
    if (!rawCity) {
      return res.status(400).json({ error: 'Parametro city es obligatorio.' });
    }

    const city = sanitizeCity(rawCity);
    if (!city) {
      return res.status(400).json({ error: 'Ciudad inválida después del saneamiento.' });
    }

    const cached = getCache(city);
    if (cached) {
      return res.json({ fromCache: true, ...cached });
    }

    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=es&format=json`;
    const geoRes = await fetch(geoUrl, { method: 'GET' });
    if (!geoRes.ok) {
      return res.status(502).json({ error: `Error geocoding API: ${geoRes.status}` });
    }

    const geoJson = await geoRes.json();
    const place = (geoJson.results || [])[0];
    if (!place) {
      return res.status(404).json({ error: 'Ciudad no encontrada.' });
    }

    const { latitude, longitude, name: placeName, country } = place;
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,cloudcover,windspeed_10m&timezone=auto`;
    const weatherRes = await fetch(weatherUrl, { method: 'GET' });

    if (!weatherRes.ok) {
      return res.status(502).json({ error: `Error clima API: ${weatherRes.status}` });
    }
    const weatherJson = await weatherRes.json();

    if (!weatherJson.current_weather) {
      return res.status(502).json({ error: 'No se recibió current_weather de Open-Meteo.' });
    }

    const responsePayload = {
      city: placeName,
      country,
      latitude,
      longitude,
      timezone: weatherJson.timezone,
      current_weather: weatherJson.current_weather,
      hourly: weatherJson.hourly,
      cached_until: Date.now() + CACHE_TTL,
    };

    setCache(city, responsePayload);

    return res.json({ fromCache: false, ...responsePayload });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.listen(port, () => {
  console.log(`Servidor de clima en http://localhost:${port}`);
  console.log('Endpoint: /api/weather?city=CiudadEjemplo');
});
