
import React, { useEffect, useState } from 'react';
import { fetchWeatherData, getDeviceLocation, getWeatherInfo, getAgriAdvice, searchCity } from '../services/weatherService';
import { WeatherData, LocationSearchResult, Language, UserProfile } from '../types';
import { translations } from '../services/translations';
import { X, Wind, Droplets, Sun, Cloud, CloudRain, CloudLightning, CloudFog, MapPin, Loader2, Sprout, Umbrella, Search, Navigation, Edit2, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';

interface WeatherModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  userProfile: UserProfile | null;
}

const WeatherIcon: React.FC<{ name: string; className?: string }> = ({ name, className }) => {
  switch (name) {
    case 'sun': return <Sun className={className} />;
    case 'cloud-sun': return <Cloud className={className} />;
    case 'cloud-fog': return <CloudFog className={className} />;
    case 'cloud-drizzle': return <CloudRain className={className} />;
    case 'cloud-rain': return <CloudRain className={className} />;
    case 'snowflake': return <Wind className={className} />; 
    case 'cloud-rain-wind': return <CloudRain className={className} />;
    case 'cloud-lightning': return <CloudLightning className={className} />;
    default: return <Cloud className={className} />;
  }
};

const WeatherModal: React.FC<WeatherModalProps> = ({ isOpen, onClose, language, userProfile }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = translations[language];
  
  // Search State
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
  const [isSearchingApi, setIsSearchingApi] = useState(false);

  useEffect(() => {
    if (isOpen && !weather) {
      loadWeatherAuto(true);
    }
  }, [isOpen]);

  const loadWeatherAuto = async (silent = false) => {
    setLoading(true);
    setError(null);
    setIsSearching(false);
    try {
      const location = await getDeviceLocation();
      const data = await fetchWeatherData(location.lat, location.lon);
      setWeather(data);
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : "Location access needed.";
      
      const isPermissionIssue = (err as any).code === 1 || 
                                msg.toLowerCase().includes("denied") || 
                                msg.toLowerCase().includes("access") ||
                                msg === "Location access was denied.";

      if (!isPermissionIssue) {
        console.error("Weather load error:", err);
        if (!silent) {
          setError(msg);
        }
      } else {
        // Explicitly clear error for permission issues
        setError(null);
      }
      
      setIsSearching(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearchingApi(true);
    const results = await searchCity(searchQuery);
    setSearchResults(results);
    setIsSearchingApi(false);
  };

  const selectLocation = async (loc: LocationSearchResult) => {
    setLoading(true);
    setError(null);
    setIsSearching(false);
    setSearchResults([]);
    setSearchQuery('');
    
    try {
      const data = await fetchWeatherData(loc.latitude, loc.longitude, loc.name);
      setWeather(data);
    } catch (err) {
      setError("Failed to load weather for selected location.");
      setIsSearching(true);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={onClose}></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full">
          {/* Header */}
          <div className="bg-agri-600 px-4 py-5 sm:px-6 flex justify-between items-center">
            <h3 className="text-lg leading-6 font-medium text-white flex items-center" id="modal-title">
              <Sun className="h-5 w-5 mr-2" />
              {t.agriForecast}
            </h3>
            <button onClick={onClose} className="bg-agri-700 rounded-full p-1 hover:bg-agri-500 text-white focus:outline-none">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="bg-gray-50 px-4 py-5 sm:p-6 min-h-[300px]">
            {/* Search Bar */}
            {(isSearching || !weather) && !loading && (
              <div className="mb-6 animate-fade-in">
                 {error && (
                   <div className="mb-4 p-3 bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg flex items-start animate-fade-in">
                     <AlertTriangle className="h-5 w-5 mr-2 flex-shrink-0" />
                     <span>{error}</span>
                   </div>
                 )}

                 <div className="mb-4 text-center">
                   <p className="text-sm text-gray-600">{t.searchLocation}</p>
                 </div>
                 <form onSubmit={handleSearch} className="flex gap-2 mb-2">
                    <input 
                      type="text" 
                      placeholder={t.searchPlaceholder} 
                      className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-agri-500 focus:border-agri-500"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                    <button 
                      type="submit"
                      disabled={isSearchingApi}
                      className="bg-agri-600 text-white px-4 py-2 rounded-lg hover:bg-agri-700 disabled:opacity-50"
                    >
                      {isSearchingApi ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
                    </button>
                 </form>
                 
                 {searchResults.length > 0 && (
                   <ul className="bg-white border border-gray-200 rounded-lg shadow-sm divide-y divide-gray-100 max-h-48 overflow-y-auto mb-4">
                     {searchResults.map((loc) => (
                       <li key={loc.id}>
                         <button 
                           onClick={() => selectLocation(loc)}
                           className="w-full text-left px-4 py-2 hover:bg-agri-50 transition-colors text-sm"
                         >
                           <span className="font-bold text-gray-900">{loc.name}</span>
                           <span className="text-gray-500 ml-2">{loc.admin1 ? `${loc.admin1}, ` : ''}{loc.country}</span>
                         </button>
                       </li>
                     ))}
                   </ul>
                 )}

                 <div className="text-center mt-4 pt-4 border-t border-gray-200">
                    <button 
                      onClick={() => loadWeatherAuto(false)} 
                      className="text-xs text-agri-600 flex items-center justify-center w-full hover:text-agri-800 font-medium"
                    >
                      <Navigation className="h-3 w-3 mr-1" /> {t.useGps}
                    </button>
                 </div>
              </div>
            )}

            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 text-agri-600 animate-spin mb-3" />
                <p className="text-sm text-gray-500 mb-4">{t.loadingWeather}</p>
                <button 
                  onClick={() => { setLoading(false); setIsSearching(true); }}
                  className="text-sm text-agri-600 hover:underline bg-white px-3 py-1 rounded border border-agri-100 shadow-sm"
                >
                  {t.takingTooLong}
                </button>
              </div>
            ) : error && !isSearching ? (
              <div className="text-center py-8 text-red-600">
                <div className="flex justify-center mb-2"><AlertTriangle className="h-8 w-8 text-red-500"/></div>
                <p>{typeof error === 'string' ? error : 'An unknown error occurred'}</p>
                <button onClick={() => setIsSearching(true)} className="mt-4 px-4 py-2 bg-white border border-gray-300 rounded-md text-sm font-medium hover:bg-gray-50">
                  {t.manualSearch}
                </button>
              </div>
            ) : weather && !isSearching ? (
              <div className="animate-fade-in">
                {/* Current Conditions */}
                <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-200 relative group">
                   <button 
                     onClick={() => setIsSearching(true)}
                     className="absolute top-4 right-4 p-2 text-gray-400 hover:text-agri-600 hover:bg-gray-50 rounded-full transition-colors"
                     title="Change Location"
                   >
                     <Edit2 className="h-4 w-4" />
                   </button>

                   <div className="flex items-start justify-between mb-4">
                      <div>
                         <div 
                           className="text-xs text-gray-500 flex items-center mb-1 font-medium cursor-pointer hover:text-agri-600 transition-colors"
                           onClick={() => setIsSearching(true)}
                           title="Click to change location"
                         >
                            <MapPin className="h-3 w-3 mr-1 text-agri-500" />
                            {weather.location.name ? weather.location.name : `${weather.location.latitude.toFixed(2)}, ${weather.location.longitude.toFixed(2)}`}
                            <span className="ml-2 text-xs text-agri-500 opacity-0 group-hover:opacity-100 transition-opacity underline">Change</span>
                         </div>
                         <div className="text-4xl font-bold text-gray-900">
                            {Math.round(weather.current.temperature)}°C
                         </div>
                         <div className={`text-sm font-medium ${getWeatherInfo(weather.current.weatherCode).color} flex items-center mt-1`}>
                            <WeatherIcon name={getWeatherInfo(weather.current.weatherCode).icon} className="h-4 w-4 mr-1" />
                         </div>
                      </div>
                      <div className="text-right space-y-2 pr-8">
                         <div className="flex items-center justify-end text-gray-600 text-sm">
                            <Wind className="h-4 w-4 mr-2 text-gray-400" />
                            {weather.current.windSpeed} km/h
                         </div>
                         <div className="flex items-center justify-end text-gray-600 text-sm">
                            <Droplets className="h-4 w-4 mr-2 text-gray-400" />
                            {weather.current.humidity}% {t.humidity}
                         </div>
                      </div>
                   </div>

                   {/* Agri Advice Chips */}
                   <div className="space-y-2 border-t border-gray-100 pt-4">
                      {getAgriAdvice(weather.current, userProfile, language).map((advice, idx) => (
                        <div key={idx} className={`text-xs px-3 py-2 rounded-lg flex items-start ${
                          advice.type === 'warning' ? 'bg-red-50 text-red-700' : 
                          advice.type === 'good' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'
                        }`}>
                           {advice.type === 'warning' ? <Umbrella className="h-4 w-4 mr-2 flex-shrink-0" /> : <Sprout className="h-4 w-4 mr-2 flex-shrink-0" />}
                           {advice.text}
                        </div>
                      ))}
                   </div>
                </div>

                {/* 7 Day Forecast */}
                <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3">{t.planning7Day}</h4>
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100">
                  {weather.daily.time.map((date, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                       <div className="w-16 text-xs font-medium text-gray-500">
                         {idx === 0 ? t.today : format(new Date(date), 'EEE')}
                       </div>
                       <div className="flex-1 flex items-center">
                          <WeatherIcon 
                            name={getWeatherInfo(weather.daily.weatherCode[idx]).icon} 
                            className={`h-5 w-5 mr-3 ${getWeatherInfo(weather.daily.weatherCode[idx]).color}`} 
                          />
                       </div>
                       <div className="flex items-center space-x-4 text-sm">
                          {weather.daily.rainProb[idx] > 30 && (
                            <div className="flex items-center text-blue-600 w-12 justify-end">
                               <Droplets className="h-3 w-3 mr-1" />
                               {weather.daily.rainProb[idx]}%
                            </div>
                          )}
                          <div className="w-16 text-right">
                             <span className="font-medium text-gray-900">{Math.round(weather.daily.maxTemp[idx])}°</span>
                             <span className="text-gray-400 ml-1">/ {Math.round(weather.daily.minTemp[idx])}°</span>
                          </div>
                       </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WeatherModal;
