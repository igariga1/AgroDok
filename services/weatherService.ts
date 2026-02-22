
import { WeatherData, LocationSearchResult, UserProfile, Language } from '../types';
import { translations } from './translations';

// Open-Meteo is free for non-commercial use and requires no API key.
const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

export const getDeviceLocation = (): Promise<{lat: number, lon: number}> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by your browser"));
    } else {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lon: position.coords.longitude
          });
        },
        (error) => {
          // Convert GeolocationPositionError to standard Error with readable message
          // Uses numeric codes: 1 = PERMISSION_DENIED, 2 = POSITION_UNAVAILABLE, 3 = TIMEOUT
          let message = "Unable to access location.";
          switch(error.code) {
            case 1: message = "Location access was denied."; break;
            case 2: message = "Location information is currently unavailable."; break;
            case 3: message = "Location request timed out."; break;
          }
          // Attach code to error object for better handling
          const err = new Error(message);
          (err as any).code = error.code;
          reject(err);
        },
        { timeout: 10000, maximumAge: 60000 } // 10s timeout
      );
    }
  });
};

export const searchCity = async (query: string): Promise<LocationSearchResult[]> => {
  if (!query || query.length < 2) return [];
  
  const params = new URLSearchParams({
    name: query,
    count: '5',
    language: 'en',
    format: 'json'
  });

  try {
    const response = await fetch(`${GEOCODING_URL}?${params.toString()}`);
    if (!response.ok) throw new Error('Geocoding failed');
    
    const data = await response.json();
    if (!data.results) return [];

    return data.results.map((item: any) => ({
      id: item.id,
      name: item.name,
      latitude: item.latitude,
      longitude: item.longitude,
      country: item.country,
      admin1: item.admin1
    }));
  } catch (error) {
    console.error("Search city failed", error);
    return [];
  }
};

export const fetchWeatherData = async (lat: number, lon: number, cityName?: string): Promise<WeatherData> => {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    current: 'temperature_2m,relative_humidity_2m,is_day,precipitation,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto'
  });

  const response = await fetch(`${BASE_URL}?${params.toString()}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch weather data');
  }

  const data = await response.json();

  return {
    current: {
      temperature: data.current.temperature_2m,
      humidity: data.current.relative_humidity_2m,
      windSpeed: data.current.wind_speed_10m,
      weatherCode: data.current.weather_code,
      isDay: data.current.is_day === 1
    },
    daily: {
      time: data.daily.time,
      weatherCode: data.daily.weather_code,
      maxTemp: data.daily.temperature_2m_max,
      minTemp: data.daily.temperature_2m_min,
      rainProb: data.daily.precipitation_probability_max
    },
    location: {
      latitude: lat,
      longitude: lon,
      name: cityName
    }
  };
};

// WMO Weather interpretation code
export const getWeatherInfo = (code: number) => {
  // Map WMO codes to human readable labels and icon names (mapped in component)
  if (code === 0) return { label: 'Clear Sky', icon: 'sun', color: 'text-yellow-500' };
  if (code >= 1 && code <= 3) return { label: 'Partly Cloudy', icon: 'cloud-sun', color: 'text-gray-500' };
  if (code >= 45 && code <= 48) return { label: 'Foggy', icon: 'cloud-fog', color: 'text-gray-400' };
  if (code >= 51 && code <= 55) return { label: 'Drizzle', icon: 'cloud-drizzle', color: 'text-blue-400' };
  if (code >= 61 && code <= 67) return { label: 'Rain', icon: 'cloud-rain', color: 'text-blue-600' };
  if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'snowflake', color: 'text-blue-200' };
  if (code >= 80 && code <= 82) return { label: 'Heavy Rain', icon: 'cloud-rain-wind', color: 'text-blue-800' };
  if (code >= 95 && code <= 99) return { label: 'Thunderstorm', icon: 'cloud-lightning', color: 'text-purple-600' };
  
  return { label: 'Unknown', icon: 'cloud', color: 'text-gray-500' };
};

export const getAgriAdvice = (current: WeatherData['current'], userProfile: UserProfile | null, language: Language) => {
  const advice = [];
  const t = translations[language];

  // 1. Wind & Spraying Logic
  if (current.windSpeed > 15) {
    advice.push({ type: 'warning', text: t.highWind });
    // Drip/Sprinkler specific logic
    if (userProfile?.irrigationType === 'Drip/Sprinkler') {
       advice.push({ type: 'warning', text: t.irrigationSprinklerWind });
    }
  } else {
    advice.push({ type: 'good', text: t.lowWind });
  }

  // 2. Moisture & Disease Logic
  if (current.weatherCode >= 51 || current.humidity > 85) {
    advice.push({ type: 'warning', text: t.highMoisture });
    advice.push({ type: 'info', text: t.skipIrrigation });
    
    // Clay Soil - Risk of waterlogging
    if (userProfile?.soilType === 'Clay') {
       advice.push({ type: 'warning', text: t.soilClayRain });
    }
  } else {
    // Normal/Dry Conditions
    advice.push({ type: 'info', text: t.monitorSoil });
    
    // Rain-fed Specific
    if (userProfile?.irrigationType === 'Rain-fed') {
       // Ideally check forecast, but for current we can warn if dry
       advice.push({ type: 'warning', text: t.irrigationRainFed });
    }
  }

  // 3. Heat Stress & Soil Retention Logic
  if (current.temperature > 30) {
    advice.push({ type: 'warning', text: t.heatStress });
    
    // Sandy Soil - Critical Water Loss
    if (userProfile?.soilType === 'Sandy') {
       advice.push({ type: 'warning', text: t.soilSandyHeat });
    }
  }

  return advice;
};
