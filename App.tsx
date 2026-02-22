
import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ImageUpload from './components/ImageUpload';
import AnalysisResult from './components/AnalysisResult';
import HistoryPanel from './components/HistoryPanel';
import WeatherModal from './components/WeatherModal';
import ProfileModal from './components/ProfileModal';
import ChatInterface from './components/ChatInterface';
import { analyzeCropImage } from './services/geminiService';
import { dbService } from './services/supabaseService';
import { DiseaseAnalysis, AnalysisStatus, HistoryItem, UserProfile, Language, ChatMessage } from './types';
import { AlertCircle, MessageCircle } from 'lucide-react';
import { translations } from './services/translations';

const generateId = () => (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11);

function App() {
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [result, setResult] = useState<DiseaseAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [thoughtStep, setThoughtStep] = useState<string>("");
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [analysisTimestamp, setAnalysisTimestamp] = useState<number | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [chatHistory, setChatHistory] = useState<Record<string, ChatMessage[]>>({}); 
  
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isWeatherOpen, setIsWeatherOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const t = translations[language];

  useEffect(() => {
    const savedHistory = localStorage.getItem('agri_history');
    if (savedHistory) try { setHistory(JSON.parse(savedHistory)); } catch (e) { console.error(e); }
    const savedProfile = localStorage.getItem('agri_user_profile');
    if (savedProfile) try { setUserProfile(JSON.parse(savedProfile)); } catch (e) { console.error(e); }
    const savedChats = localStorage.getItem('agri_chat_history');
    if (savedChats) try { setChatHistory(JSON.parse(savedChats)); } catch (e) { console.error(e); }
  }, []);

  const saveToHistory = async (analysis: DiseaseAnalysis, analysisImg: string, thumbImg: string, hash: string, timestamp: number) => {
    const newItem: HistoryItem = { id: generateId(), timestamp, imageUrl: thumbImg, analysisImageUrl: analysisImg, imageHash: hash, analysis, status: 'detected', isSynced: false };
    const updatedHistory = [newItem, ...history].slice(0, 15); 
    setHistory(updatedHistory);
    localStorage.setItem('agri_history', JSON.stringify(updatedHistory));

    try {
      await dbService.saveDiagnosis(userProfile?.id || 'guest', analysisImg, analysis);
      const syncedHistory = updatedHistory.map(item => item.id === newItem.id ? { ...item, isSynced: true } : item);
      setHistory(syncedHistory);
      localStorage.setItem('agri_history', JSON.stringify(syncedHistory));
    } catch (e) { console.error(e); }
  };

  const updateHistoryStatus = (id: string, newStatus: 'detected' | 'treated' | 'resolved') => {
    const updatedHistory = history.map(item => item.id === id ? { ...item, status: newStatus } : item);
    setHistory(updatedHistory);
    localStorage.setItem('agri_history', JSON.stringify(updatedHistory));
  };

  const handleSaveProfile = async (profile: UserProfile) => {
    setUserProfile(profile);
    localStorage.setItem('agri_user_profile', JSON.stringify(profile));
    setIsProfileOpen(false);
    try { await dbService.syncProfile(profile); } catch (e) { console.error(e); }
  };

  const handleHistorySelect = (item: HistoryItem) => {
    setResult(item.analysis);
    setCurrentImage(item.analysisImageUrl || item.imageUrl); 
    setAnalysisTimestamp(item.timestamp);
    setStatus(AnalysisStatus.SUCCESS);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageSelected = async (analysisBase64: string, thumbBase64: string, hash: string, savedBytes: number, userPlantType?: string) => {
    const existing = history.find(item => item.imageHash === hash);
    if (existing) { handleHistorySelect(existing); return; }

    setCurrentImage(analysisBase64);
    setStatus(AnalysisStatus.ANALYZING);
    setError(null);
    setResult(null);

    const steps = [
      userPlantType ? `${t.loadingContext} ${userPlantType}...` : t.detectingSpecies,
      t.preprocessing, t.identifying, t.detectingLesions, t.accessingDb, t.synthesizing
    ];

    let stepIndex = 0;
    const interval = setInterval(() => {
      if (stepIndex < steps.length) setThoughtStep(steps[stepIndex++]);
    }, 800);

    try {
      const base64ForApi = analysisBase64.split(',')[1] || analysisBase64;
      const analysis = await analyzeCropImage(base64ForApi, userPlantType, language);
      clearInterval(interval);
      setResult(analysis);
      const ts = Date.now();
      setAnalysisTimestamp(ts);
      setStatus(AnalysisStatus.SUCCESS);
      
      if (userProfile) handleSaveProfile({ ...userProfile, totalBytesSaved: (userProfile.totalBytesSaved || 0) + savedBytes });
      await saveToHistory(analysis, analysisBase64, thumbBase64, hash, ts);
    } catch (err) {
      clearInterval(interval);
      setError("Failed to analyze the image. Clearer photo needed.");
      setStatus(AnalysisStatus.ERROR);
    }
  };

  const currentAnalysisId = result ? (history.find(h => h.analysis === result)?.id || 'current') : 'general';

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header onToggleHistory={() => setIsHistoryOpen(true)} onToggleWeather={() => setIsWeatherOpen(true)} onToggleProfile={() => setIsProfileOpen(true)} userProfile={userProfile} language={language} setLanguage={setLanguage} />
      <HistoryPanel isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} history={history} onSelect={handleHistorySelect} language={language} onUpdateStatus={updateHistoryStatus} />
      <WeatherModal isOpen={isWeatherOpen} onClose={() => setIsWeatherOpen(false)} language={language} userProfile={userProfile} />
      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} profile={userProfile} onSave={handleSaveProfile} language={language} />

      <ChatInterface 
        isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} analysis={result} language={language}
        messages={chatHistory[currentAnalysisId] || []}
        onMessagesChange={(msgs) => {
          const newChats = { ...chatHistory, [currentAnalysisId]: msgs };
          setChatHistory(newChats);
          localStorage.setItem('agri_chat_history', JSON.stringify(newChats));
        }}
      />
      
      <main className="flex-grow py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {status === AnalysisStatus.IDLE && (
            <div className="text-center mb-6 sm:mb-12 animate-fade-in">
              <h1 className="text-3xl font-extrabold text-gray-900 sm:text-5xl lg:text-6xl">{t.protectHarvest} <span className="text-agri-600">{t.harvestHighlight}</span></h1>
              <p className="mt-3 sm:mt-5 max-w-xl mx-auto text-lg sm:text-xl text-gray-500">{t.heroDesc}</p>
            </div>
          )}

          {(status === AnalysisStatus.IDLE || status === AnalysisStatus.ANALYZING) && (
             <ImageUpload onImageSelected={handleImageSelected} isAnalyzing={status === AnalysisStatus.ANALYZING} language={language} />
          )}
          
          {status === AnalysisStatus.IDLE && !userProfile && (
             <div className="max-w-2xl mx-auto mt-8 text-center animate-fade-in">
                <div className="relative mb-6"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200"></div></div><div className="relative flex justify-center"><span className="px-2 bg-gray-50 text-sm text-gray-500">{t.firstTime}</span></div></div>
                <button onClick={() => setIsProfileOpen(true)} className="inline-flex items-center px-6 py-3 border border-gray-300 shadow-sm text-base font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:text-agri-600 transition-colors">{t.setupProfile}</button>
             </div>
          )}

          {status === AnalysisStatus.ANALYZING && (
            <div className="max-w-2xl mx-auto mb-8 bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center space-x-3">
               <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-agri-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                  <div className="w-2 h-2 bg-agri-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-agri-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
               </div>
               <span className="text-sm font-mono text-agri-800">{thoughtStep}</span>
            </div>
          )}

          {status === AnalysisStatus.ERROR && (
            <div className="max-w-2xl mx-auto mb-8 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center text-red-800">
              <AlertCircle className="h-5 w-5 mr-3" />
              <div><p className="font-medium">Error</p><p className="text-sm">{error}</p><button onClick={() => setStatus(AnalysisStatus.IDLE)} className="mt-2 text-sm font-bold underline">Try Again</button></div>
            </div>
          )}

          {status === AnalysisStatus.SUCCESS && result && (
            <div>
              <div className="mb-6 flex justify-center no-print"><button onClick={() => { setStatus(AnalysisStatus.IDLE); setResult(null); setCurrentImage(null); }} className="text-sm text-agri-600 hover:text-agri-800 font-medium flex items-center px-4 py-2 bg-white rounded-full shadow-sm border border-gray-200">← {t.analyzeAnother}</button></div>
              <AnalysisResult data={result} imageUrl={currentImage} userProfile={userProfile} timestamp={analysisTimestamp} language={language} />
            </div>
          )}
        </div>
      </main>

      <div className="fixed bottom-6 right-4 sm:right-6 z-40 no-print">
        <button onClick={() => setIsChatOpen(true)} className="group flex items-center justify-center w-12 h-12 bg-agri-600 text-white rounded-full shadow-lg hover:bg-agri-700 hover:scale-105 transition-all"><MessageCircle className="h-6 w-6" /><span className="hidden sm:block absolute right-14 bg-gray-800 text-white text-xs font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">{t.askExpert}</span></button>
      </div>

      <footer className="bg-white border-t border-gray-200 py-8 no-print"><div className="max-w-7xl mx-auto px-4 text-center text-gray-400">&copy; 2025 AyoVision. Precision agriculture diagnostic tool.</div></footer>
    </div>
  );
}

export default App;
