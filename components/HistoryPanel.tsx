
import React from 'react';
import { HistoryItem, Language } from '../types';
import { X, Calendar, ChevronRight, Search, CheckCircle, Clock, AlertTriangle, TrendingUp, Info } from 'lucide-react';
import { format } from 'date-fns';
import { translations } from '../services/translations';
import { getImgSrc } from '../services/imageUtils';

interface HistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  language: Language;
  onUpdateStatus: (id: string, newStatus: 'detected' | 'treated' | 'resolved') => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ isOpen, onClose, history, onSelect, language, onUpdateStatus }) => {
  const t = translations[language];

  const getWeeklyOutbreak = () => {
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const recent = history.filter(h => h.timestamp > oneWeekAgo && !h.analysis.isHealthy);
    if (recent.length === 0) return null;

    const counts: Record<string, number> = {};
    recent.forEach(item => {
      const name = item.analysis.diseaseName;
      if (name) counts[name] = (counts[name] || 0) + 1;
    });

    let topDisease = '';
    let maxCount = 0;
    Object.entries(counts).forEach(([name, count]) => {
      if (count > maxCount) { maxCount = count; topDisease = name; }
    });

    return maxCount > 1 ? { topDisease, maxCount } : null;
  };

  const outbreak = getWeeklyOutbreak();

  const getStatusConfig = (status: string | undefined) => {
    switch(status) {
      case 'resolved': return { color: 'bg-green-100 text-green-800', label: t.statusResolved, icon: CheckCircle };
      case 'treated': return { color: 'bg-yellow-100 text-yellow-800', label: t.statusTreated, icon: Clock };
      default: return { color: 'bg-red-100 text-red-800', label: t.statusDetected, icon: AlertTriangle };
    }
  };

  return (
    <div className={`fixed inset-0 z-[60] overflow-hidden pointer-events-none ${isOpen ? 'pointer-events-auto' : ''}`}>
      <div className="absolute inset-0 overflow-hidden">
        <div className={`absolute inset-0 bg-gray-500 bg-opacity-75 transition-opacity duration-500 ${isOpen ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
        <section className={`absolute inset-y-0 right-0 pl-10 max-w-full flex transform transition ease-in-out duration-500 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="w-screen max-w-md">
            <div className="h-full flex flex-col bg-white shadow-xl overflow-y-scroll">
              <div className="p-6 bg-agri-600 text-white">
                <div className="flex items-start justify-between"><h2 className="text-lg font-medium">{t.historyTitle}</h2><button onClick={onClose} className="bg-agri-700 rounded-full p-1 hover:bg-agri-500"><X className="h-5 w-5" /></button></div>
                <p className="mt-2 text-sm text-agri-100">{t.historyDesc}</p>
              </div>
              <div className="p-4 flex-1 bg-gray-50">
                {history.length > 0 && (
                  <div className={`mb-6 rounded-xl border p-4 shadow-sm ${outbreak ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'}`}>
                     <div className="flex items-center mb-2">{outbreak ? <TrendingUp className="h-5 w-5 text-red-600 mr-2" /> : <Info className="h-5 w-5 text-gray-400 mr-2" />}<h3 className={`text-sm font-bold ${outbreak ? 'text-red-800' : 'text-gray-700'}`}>{outbreak ? t.outbreakAlert : t.weeklySummary}</h3></div>
                     {outbreak ? <p className="text-sm text-red-700 font-medium">{outbreak.maxCount} {t.casesDetected} ({outbreak.topDisease}).</p> : <p className="text-xs text-gray-500">{t.noOutbreaks}</p>}
                  </div>
                )}
                {history.length === 0 ? (
                  <div className="text-center py-12"><div className="mx-auto h-12 w-12 text-gray-400 bg-gray-100 rounded-full flex items-center justify-center mb-4"><Search className="h-6 w-6" /></div><h3 className="mt-2 text-sm font-medium text-gray-900">{t.noRecords}</h3></div>
                ) : (
                  <ul className="space-y-3">
                    {history.map((item) => {
                       const statusConfig = getStatusConfig(item.status);
                       const StatusIcon = statusConfig.icon;
                       return (
                      <li key={item.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                        <div className="flex items-center justify-between px-3 py-1 bg-gray-50 border-b border-gray-100"><div className={`flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${statusConfig.color}`}><StatusIcon className="h-3 w-3 mr-1" />{statusConfig.label}</div>
                           {item.status !== 'resolved' && <button onClick={(e) => { e.stopPropagation(); onUpdateStatus(item.id, 'resolved'); }} className="text-[10px] bg-green-50 text-green-700 px-2 py-0.5 rounded border border-green-200 font-medium">{t.markResolved}</button>}
                        </div>
                        <button onClick={() => { onSelect(item); onClose(); }} className="w-full block hover:bg-gray-50 text-left">
                          <div className="flex items-center p-4">
                            <div className="flex-shrink-0 h-16 w-16 bg-gray-200 rounded-md overflow-hidden"><img src={getImgSrc(item.imageUrl)} alt="" className="h-full w-full object-cover" /></div>
                            <div className="ml-4 flex-1"><div className="flex justify-between items-start"><h4 className="text-sm font-bold text-gray-900">{item.analysis.plantName || "Unknown"}</h4><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${item.analysis.isHealthy ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{item.analysis.isHealthy ? t.healthyBadge : t.infectedBadge}</span></div>
                              <p className="text-sm text-gray-600 mt-1 truncate w-48">{item.analysis.diseaseName}</p>
                              <div className="flex items-center mt-2 text-xs text-gray-400"><Calendar className="h-3 w-3 mr-1" />{format(new Date(item.timestamp), 'MMM d, yyyy')}</div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-gray-300 ml-2" />
                          </div>
                        </button>
                      </li>
                    )})}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HistoryPanel;
