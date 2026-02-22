
import React, { useState, useRef, useEffect } from 'react';
import { Sprout, History, CloudSun, User, Globe, ChevronDown } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../services/translations';

interface HeaderProps {
  onToggleHistory: () => void;
  onToggleWeather: () => void;
  onToggleProfile: () => void;
  userProfile: { userName: string; farmName: string } | null;
  language: Language;
  setLanguage: (lang: Language) => void;
}

const Header: React.FC<HeaderProps> = ({ onToggleHistory, onToggleWeather, onToggleProfile, userProfile, language, setLanguage }) => {
  const [isLangOpen, setIsLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const t = translations[language];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLangChange = (lang: Language) => {
    setLanguage(lang);
    setIsLangOpen(false);
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center text-agri-600 cursor-pointer" onClick={() => window.location.reload()}>
              <Sprout className="h-8 w-8 mr-2" />
              <span className="font-bold text-xl tracking-tight">{t.appTitle}</span>
            </div>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3">
            
            {/* Language Selector */}
            <div className="relative" ref={langRef}>
               <button 
                 onClick={() => setIsLangOpen(!isLangOpen)}
                 className={`flex items-center px-2 py-2 rounded-lg transition-colors ${isLangOpen ? 'bg-agri-50 text-agri-600' : 'text-gray-600 hover:text-agri-600'}`}
               >
                 <Globe className="h-5 w-5" />
                 <span className="ml-1 text-xs font-bold uppercase">{language}</span>
                 <ChevronDown className={`ml-1 h-3 w-3 transition-transform ${isLangOpen ? 'rotate-180' : ''}`} />
               </button>
               
               {isLangOpen && (
                 <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded-lg shadow-xl py-1 z-[60] animate-fade-in">
                   <button onClick={() => handleLangChange('en')} className={`block w-full text-left px-4 py-3 text-sm hover:bg-agri-50 ${language === 'en' ? 'font-bold text-agri-600 bg-agri-50' : 'text-gray-700'}`}>English</button>
                   <button onClick={() => handleLangChange('yo')} className={`block w-full text-left px-4 py-3 text-sm hover:bg-agri-50 ${language === 'yo' ? 'font-bold text-agri-600 bg-agri-50' : 'text-gray-700'}`}>Yoruba</button>
                   <button onClick={() => handleLangChange('ha')} className={`block w-full text-left px-4 py-3 text-sm hover:bg-agri-50 ${language === 'ha' ? 'font-bold text-agri-600 bg-agri-50' : 'text-gray-700'}`}>Hausa</button>
                   <button onClick={() => handleLangChange('ig')} className={`block w-full text-left px-4 py-3 text-sm hover:bg-agri-50 ${language === 'ig' ? 'font-bold text-agri-600 bg-agri-50' : 'text-gray-700'}`}>Igbo</button>
                 </div>
               )}
            </div>

            <button onClick={onToggleWeather} className="flex items-center px-3 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition-colors" title={t.forecast}>
              <CloudSun className="h-4 w-4 sm:mr-2 text-blue-500" />
              <span className="hidden sm:inline">{t.forecast}</span>
            </button>

            <button onClick={onToggleHistory} className="flex items-center px-3 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition-colors">
              <History className="h-4 w-4 sm:mr-2 text-gray-500" />
              <span className="hidden sm:inline">{t.fieldLog}</span>
            </button>

            <button 
              onClick={onToggleProfile}
              className={`flex items-center px-3 py-2 border rounded-lg shadow-sm text-sm font-medium focus:outline-none transition-colors ${
                userProfile ? 'border-agri-200 bg-agri-50 text-agri-700 hover:bg-agri-100' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <User className={`h-4 w-4 ${userProfile ? 'text-agri-600' : 'text-gray-500'} sm:mr-2`} />
              <span className="hidden sm:inline max-w-[100px] truncate">
                {userProfile ? userProfile.farmName : t.myFarm}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
