
import React, { useState, useEffect } from 'react';
import { DiseaseAnalysis, UserProfile, Language } from '../types';
import { translations } from '../services/translations';
import { getImgSrc } from '../services/imageUtils';
import { AlertTriangle, CheckCircle, Beaker, Shield, Leaf, Thermometer, FileText, Activity, Download, Loader2, User, MapPin, Volume2, Square, ClipboardCheck } from 'lucide-react';
import { format } from 'date-fns';

interface AnalysisResultProps {
  data: DiseaseAnalysis;
  imageUrl?: string | null;
  userProfile?: UserProfile | null;
  timestamp?: number | null;
  language: Language;
}

const SeverityBadge: React.FC<{ level: string, t: any }> = ({ level, t }) => {
  const colors = {
    low: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    medium: 'bg-orange-100 text-orange-800 border-orange-200',
    high: 'bg-red-100 text-red-800 border-red-200',
    critical: 'bg-red-200 text-red-900 border-red-300',
    none: 'bg-green-100 text-green-800 border-green-200',
  };
  
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${colors[level as keyof typeof colors] || colors.low}`}>
      {t.severity}: {level}
    </span>
  );
};

const ConfidenceBar: React.FC<{ score: number, t: any }> = ({ score, t }) => (
  <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2 print:border print:border-gray-300">
    <div 
      className={`h-2.5 rounded-full transition-all duration-1000 ${score > 80 ? 'bg-green-600' : score > 50 ? 'bg-yellow-500' : 'bg-red-500'}`} 
      style={{ width: `${score}%` }}
    ></div>
    <div className="flex justify-between text-xs text-gray-500 mt-1">
      <span>{t.aiConfidence}</span>
      <span className="font-medium">{score}%</span>
    </div>
  </div>
);

const FormattedTreatmentText: React.FC<{ text: string }> = ({ text }) => {
  if (!text) return null;
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  const boldKeys = ['Active Ingredient', 'Product', 'Dosage', 'Rate', 'Mix', 'Method', 'Frequency', 'Safety', 'PHI', 'Note'];

  return (
    <div className="mt-2 space-y-2">
      {lines.map((line, index) => {
        const cleanLine = line.replace(/\*\*/g, '').replace(/__/g, '');
        let parts = cleanLine.split(':');
        let separator = ':';
        if (parts.length < 2 && cleanLine.includes(' - ')) { parts = cleanLine.split(' - '); separator = ' - '; }
        
        let isBoldKey = false;
        let key = '';
        let value = cleanLine;

        if (parts.length > 1) {
            const potentialKey = parts[0].trim().replace(/^-\s*/, '').replace(/^[•\u2022]\s*/, '').trim();
            if (potentialKey.length < 40 && boldKeys.some(k => potentialKey.toLowerCase().includes(k.toLowerCase()))) {
                isBoldKey = true;
                key = potentialKey;
                value = parts.slice(1).join(separator).trim();
            }
        }

        if (isBoldKey) {
          return (
            <div key={index} className="text-sm text-gray-700 flex flex-col sm:flex-row sm:items-start">
               <span className="font-bold text-gray-900 mr-2 shrink-0">{key}:</span>
               <span className="text-gray-600">{value}</span>
            </div>
          );
        }
        return <p key={index} className="text-sm text-gray-600 leading-relaxed">{cleanLine}</p>;
      })}
    </div>
  );
};

const AnalysisResult: React.FC<AnalysisResultProps> = ({ data, imageUrl, userProfile, timestamp, language }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const t = translations[language];

  useEffect(() => {
    return () => { window.speechSynthesis.cancel(); };
  }, []);

  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    const element = document.getElementById('report-content');
    const safePlantName = data.plantName.replace(/[^a-z0-9]/gi, '_');
    const farmName = userProfile ? userProfile.farmName.replace(/[^a-z0-9]/gi, '_') : 'AyoVision';
    const filename = `Report_${farmName}_${safePlantName}_${new Date().toISOString().split('T')[0]}.pdf`;

    const opt = { margin: [10, 10, 10, 10], filename: filename, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true, logging: false }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } };
    try {
      if ((window as any).html2pdf) { await (window as any).html2pdf().set(opt).from(element).save(); }
      else { alert("PDF generator library not loaded."); }
    } catch (err) { alert("Failed to generate PDF."); } finally { setIsDownloading(false); }
  };

  const handleSpeak = () => {
    if (isSpeaking) { window.speechSynthesis.cancel(); setIsSpeaking(false); return; }
    window.speechSynthesis.cancel();
    setIsSpeaking(true);

    const parts = [`${t.appTitle} Report.`, `${t.labReport}.`, `${t.preparedFor}: ${data.plantName}.`].concat(
      data.isHealthy ? [t.healthy] : [`${t.severity}: ${data.severity}.`, `${data.diseaseName}.`],
      [`${t.aiConfidence}: ${data.confidenceScore}%.`, t.technicalAnalysis, data.technicalAnalysis]
    );
    
    const voiceLang = { en: 'en-US', ig: 'en-NG' }[language] || 'en-US';

    parts.forEach((text, index) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = voiceLang;
        u.rate = 0.9;
        if (index === parts.length - 1) { 
          u.onend = () => setIsSpeaking(false); 
          u.onerror = () => setIsSpeaking(false); 
        }
        window.speechSynthesis.speak(u);
    });
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in print:max-w-none print:w-full pb-24 sm:pb-0">
      <div className="flex flex-col sm:flex-row justify-end gap-3 mb-6 no-print">
        <button onClick={handleSpeak} className={`flex items-center justify-center px-4 py-2 border rounded-lg text-sm font-medium shadow-sm transition-colors ${isSpeaking ? 'bg-agri-100 text-agri-800 border-agri-200 animate-pulse' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
          {isSpeaking ? <Square className="h-4 w-4 mr-2 fill-current" /> : <Volume2 className="h-4 w-4 mr-2" />}
          {isSpeaking ? t.stop : t.listen}
        </button>
        <button onClick={handleDownloadPDF} disabled={isDownloading} className="flex items-center justify-center px-4 py-2 bg-agri-600 border border-transparent rounded-lg text-sm font-medium text-white hover:bg-agri-700 shadow-sm transition-colors min-w-[160px]">
          {isDownloading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />{t.generating}</> : <><Download className="h-4 w-4 mr-2" />{t.downloadPdf}</>}
        </button>
      </div>

      <div id="report-content" className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden mb-6 print:shadow-none print:border-0 print:w-full">
        <div className="p-8 border-b border-gray-200">
          <div className="flex items-start justify-between">
            <div><div className="flex items-center text-agri-800 mb-2"><Leaf className="h-6 w-6 mr-2" /><span className="font-bold text-2xl">{t.appTitle}</span></div><h1 className="text-xl font-bold text-gray-900">{t.labReport}</h1><p className="text-sm text-gray-500">{t.generatedOn} {timestamp ? format(new Date(timestamp), 'MMMM d, yyyy') : format(new Date(), 'MMMM d, yyyy')}</p></div>
            <div className="text-right"><div className="text-xs text-gray-400 uppercase tracking-wide mb-1">{t.preparedFor}</div>{userProfile ? (<><div className="font-bold text-gray-900 text-lg leading-tight">{userProfile.farmName}</div><div className="text-sm text-gray-600 mt-1 flex items-center justify-end"><User className="h-3 w-3 mr-1" /> {userProfile.userName}</div><div className="text-xs text-gray-500 mt-0.5 flex items-center justify-end"><MapPin className="h-3 w-3 mr-1" /> {userProfile.location}</div></>) : (<><div className="font-bold text-gray-900">{t.guestUser}</div><div className="text-sm text-gray-500 italic">{t.unregistered}</div></>)}</div>
          </div>
        </div>
        <div className={`p-6 sm:p-8 ${data.isHealthy ? 'bg-gradient-to-r from-green-50 to-agri-50' : 'bg-gradient-to-r from-red-50 to-orange-50'} print:bg-white`}>
          <div className="flex flex-col sm:flex-row print:flex-row justify-between items-start gap-6">
            <div className="flex-1"><div className="flex items-center gap-3 mb-2">{data.isHealthy ? <CheckCircle className="h-8 w-8 text-green-600" /> : <AlertTriangle className="h-8 w-8 text-red-600" />}<h2 className="text-3xl font-bold text-gray-900">{data.plantName}</h2></div><p className="text-lg text-gray-700 font-medium mt-1">{t.healthyBadge}: <span className="font-bold">{data.isHealthy ? t.healthy : (data.diseaseName || 'Pathology Detected')}</span></p><div className="mt-4 flex gap-2"><SeverityBadge level={data.severity} t={t} /></div></div>
            {imageUrl && (<div className="flex-shrink-0 w-32 h-32 sm:w-48 sm:h-48 rounded-lg overflow-hidden border-4 border-white shadow-sm print:border-gray-200 print:w-40 print:h-40"><img src={getImgSrc(imageUrl)} alt="" className="w-full h-full object-cover" /></div>)}
          </div>
          <div className="mt-6 bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200/50 print:border print:bg-white"><ConfidenceBar score={data.confidenceScore} t={t} /></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0 divide-y md:divide-y-0 md:divide-x divide-gray-200 print:grid-cols-2 print:divide-x print:divide-y-0">
          <div className="p-6 break-inside-avoid"><h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center"><Activity className="h-4 w-4 mr-2 text-agri-600" />{t.symptoms}</h3><ul className="space-y-2">{data.symptoms.map((symptom, idx) => (<li key={idx} className="flex items-start text-gray-700 text-sm"><span className="mr-2 mt-1.5 w-1.5 h-1.5 bg-agri-400 rounded-full flex-shrink-0"></span>{symptom}</li>))}</ul></div>
          <div className="p-6 bg-gray-50/50 print:bg-white break-inside-avoid"><h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center"><FileText className="h-4 w-4 mr-2 text-agri-600" />{t.technicalAnalysis}</h3><p className="text-sm text-gray-600 leading-relaxed italic">"{data.technicalAnalysis}"</p><div className="mt-4 pt-4 border-t border-gray-200"><h4 className="text-xs font-bold text-gray-500 mb-2">{t.potentialCauses}</h4><div className="flex flex-wrap gap-2">{data.causes.map((cause, idx) => (<span key={idx} className="px-2 py-1 bg-white border border-gray-200 rounded text-xs text-gray-600">{cause}</span>))}</div></div></div>
        </div>
        {!data.isHealthy && (<div className="p-6 sm:p-8 break-inside-avoid"><div className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm print:shadow-none print:border"><div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex items-center"><ClipboardCheck className="h-5 w-5 text-agri-600 mr-3" /><h3 className="text-lg font-bold text-gray-900 tracking-tight">{t.preventionPlan}</h3></div><div className="p-6 bg-white grid grid-cols-1 md:grid-cols-3 gap-6 print:grid-cols-3"><div className="bg-white rounded-xl border border-gray-200 p-5 h-full"><div className="flex items-center mb-4 text-red-600"><Beaker className="h-5 w-5 mr-2" /><h3 className="font-bold text-sm uppercase tracking-wide">{t.chemicalControl}</h3></div><ul className="space-y-4">{data.treatments.filter(t => t.type === 'chemical').map((t, i) => (<li key={i}><p className="font-semibold text-gray-900 text-sm">{t.title}</p><FormattedTreatmentText text={t.description} /></li>))}{data.treatments.filter(t => t.type === 'chemical').length === 0 && (<li className="text-sm text-gray-400 italic">{t.noChemical}</li>)}</ul></div><div className="bg-white rounded-xl border border-gray-200 p-5 h-full"><div className="flex items-center mb-4 text-green-600"><Leaf className="h-5 w-5 mr-2" /><h3 className="font-bold text-sm uppercase tracking-wide">{t.biologicalControl}</h3></div><ul className="space-y-4">{data.treatments.filter(t => t.type === 'biological').map((t, i) => (<li key={i}><p className="font-semibold text-gray-900 text-sm">{t.title}</p><FormattedTreatmentText text={t.description} /></li>))}{data.treatments.filter(t => t.type === 'biological').length === 0 && (<li className="text-sm text-gray-400 italic">{t.noBiological}</li>)}</ul></div><div className="bg-white rounded-xl border border-gray-200 p-5 h-full"><div className="flex items-center mb-4 text-amber-600"><Thermometer className="h-5 w-5 mr-2" /><h3 className="font-bold text-sm uppercase tracking-wide">{t.culturalPractices}</h3></div><ul className="space-y-4">{data.treatments.filter(t => t.type === 'cultural').map((t, i) => (<li key={i}><p className="font-semibold text-gray-900 text-sm">{t.title}</p><FormattedTreatmentText text={t.description} /></li>))}{data.treatments.filter(t => t.type === 'cultural').length === 0 && (<li className="text-sm text-gray-400 italic">{t.noCultural}</li>)}</ul></div></div></div></div>)}
        {!data.isHealthy && (<div className="px-6 pb-6 break-inside-avoid"><div className="bg-earth-50 rounded-xl border border-earth-200 p-6 print:bg-white print:border-gray-200"><div className="flex items-center mb-4 text-earth-800"><Shield className="h-6 w-6 mr-2" /><h3 className="font-bold">{t.preventionPlan}</h3></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{data.preventativeMeasures.map((measure, idx) => (<div key={idx} className="flex items-start"><div className="flex-shrink-0 h-5 w-5 flex items-center justify-center rounded-full bg-earth-200 text-earth-800 text-xs font-bold mt-0.5 mr-3">{idx + 1}</div><p className="text-sm text-earth-900">{measure}</p></div>))}</div></div></div>)}
      </div>
    </div>
  );
};

export default AnalysisResult;
