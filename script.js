// API de clima para principiantes con Open-Meteo y caché localStorage.
// No se usa clave secreta: la API de Open-Meteo es pública.
// Se incluyó manejo de errores y mensajes amigables.

const searchBtn = document.getElementById('searchBtn');
const cityInput = document.getElementById('cityInput');
const weatherCards = document.getElementById('weatherCards');
const messageBox = document.getElementById('message');

// Configuración de caché y expiración (milisegundos).
const CACHE_KEY = 'clima-facil-cache';
const CACHE_TTL = 1000 * 60 * 10; // 10 minutos

searchBtn.addEventListener('click', () => {
  const city = cityInput.value.trim();
  if (!city) {
    showMessage('Por favor ingresa el nombre de una ciudad.', 'warning');
    return;
  }
  fetchWeatherForCity(city);
});

cityInput.addEventListener('keyup', (event) => {
  if (event.key === 'Enter') {
    searchBtn.click();
  }
});

function showMessage(text, type = 'info') {
  messageBox.textContent = text;
  messageBox.className = `alert alert-${type}`;
}

function setCache(city, payload) {
  try {
    const currentValue = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    currentValue[city.toLowerCase()] = {
      data: payload,
      timestamp: Date.now(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(currentValue));
  } catch (error) {
    console.warn('Error guardando caché:', error);
  }
}

function getCache(city) {
  try {
    const currentValue = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    const entry = currentValue[city.toLowerCase()];
    if (!entry) return null;
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      return null; // caché expirado
    }
    return entry.data;
  } catch (error) {
    console.warn('Error leyendo caché:', error);
    return null;
  }
}

async function fetchWeatherForCity(city) {
  const cached = getCache(city);
  if (cached) {
    displayWeather(cached, city, true);
    return;
  }

  showMessage('Buscando coordenadas...', 'info');

  try {
    const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=es&format=json`;
    const geocodeResp = await fetch(geocodeUrl);

    if (!geocodeResp.ok) {
      throw new Error(`Error geocoding API: ${geocodeResp.status}`);
    }

    const geocodeData = await geocodeResp.json();
    const place = (geocodeData.results || [])[0];

    if (!place) {
      throw new Error('Ciudad no encontrada. Verifica el nombre e inténtalo otra vez. Prueba a ingresar la ciudad como "Santiago de Chile", abstenerse de puntos y comas');
    }

    const { latitude, longitude, name, country } = place;
    showMessage(`Coordenadas halladas para ${name}, ${country}. Obteniendo clima...`, 'info');

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,cloudcover,windspeed_10m&timezone=auto`;
    const weatherResp = await fetch(weatherUrl);

    if (!weatherResp.ok) {
      throw new Error(`Error clima API: ${weatherResp.status}`);
    }

    const weatherData = await weatherResp.json();
    if (!weatherData.current_weather) {
      throw new Error('No hay datos de clima disponibles en este momento.');
    }

    setCache(city, { place: { name, country }, weatherData });
    displayWeather({ place: { name, country }, weatherData }, city, false);
  } catch (error) {
    console.error(error);
    showMessage(`Error: ${error.message || 'Algo falló'} `, 'danger');
    weatherCards.innerHTML = '';
  }
}

function displayWeather(payload, city, fromCache) {
  const { place, weatherData } = payload;
  const { current_weather: cw, hourly, timezone } = weatherData;

  showMessage(
    `Clima de ${place.name}, ${place.country}. ${fromCache ? '(Datos en caché)' : '(Datos nuevos)'}`,
    'success'
  );

  const now = new Date(cw.time);
  const humidityIndex = hourly.relativehumidity_2m?.[0] ?? 'N/A';
  const cloudsIndex = hourly.cloudcover?.[0] ?? 'N/A';
  const windIndex = hourly.windspeed_10m?.[0] ?? 'N/A';

  weatherCards.innerHTML = `
    <div class="col-12 col-md-8">
      <div class="card shadow-sm">
        <div class="card-body">
          <h5 class="card-title">Clima actual</h5>
          <p class="card-text">${now.toLocaleString()} (${timezone})</p>
          <ul class="list-group list-group-flush">
            <li class="list-group-item"><strong>Temperatura:</strong> ${cw.temperature} °C</li>
            <li class="list-group-item"><strong>Velocidad del viento:</strong> ${cw.windspeed} km/h</li>
            <li class="list-group-item"><strong>Dirección del viento:</strong> ${cw.winddirection}°</li>
            <li class="list-group-item"><strong>Condición (interpretada):</strong> ${cw.weathercode}</li>
            <li class="list-group-item"><strong>Humedad aproximada:</strong> ${humidityIndex}%</li>
            <li class="list-group-item"><strong>Nubosidad aproximada:</strong> ${cloudsIndex}%</li>
            <li class="list-group-item"><strong>Velocidad estimada por hora:</strong> ${windIndex} km/h</li>
          </ul>
          <div class="alert alert-light mt-3" role="alert">
            Sugerencia para principiantes: si quieres un valor más claro de "weathercode",
            puedes consultar <a href="https://open-meteo.com/en/docs" target="_blank">documentación Open-Meteo</a>.
          </div>
        </div>
      </div>
    </div>
  `;
}

// Mensaje inicial para orientar al usuario.
showMessage('Ingresa ciudad y presiona Buscar clima.', 'info');
