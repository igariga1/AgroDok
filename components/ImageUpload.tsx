
import React, { useCallback, useState } from 'react';
import { Upload, Camera, Image as ImageIcon, X, Sprout, Info, Zap } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../services/translations';
import { processImageForStorage, getBase64Size, ProcessedImages } from '../services/imageUtils';
import CameraGuideModal from './CameraGuideModal';

interface ImageUploadProps {
  onImageSelected: (analysisBase64: string, thumbBase64: string, hash: string, savedBytes: number, userPlantType?: string) => void;
  isAnalyzing: boolean;
  language: Language;
}

const ImageUpload: React.FC<ImageUploadProps> = ({ onImageSelected, isAnalyzing, language }) => {
  const [processed, setProcessed] = useState<ProcessedImages | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [userPlantType, setUserPlantType] = useState<string>("");
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  
  const t = translations[language];

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    
    const reader = new FileReader();
    reader.onloadend = async () => {
      const originalBase64 = reader.result as string;
      const result = await processImageForStorage(originalBase64);
      setProcessed(result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const clearImage = () => {
    setProcessed(null);
    setUserPlantType("");
  };

  const handleAnalyzeClick = () => {
    if (processed) {
      onImageSelected(
        processed.analysisImage, 
        processed.thumbnail, 
        processed.imageHash, 
        processed.metadata.originalSize - processed.metadata.compressedSize, 
        userPlantType || undefined
      );
    }
  };

  return (
    <>
      <CameraGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} language={language} />

      <div className="w-full max-w-2xl mx-auto mb-8">
        {processed ? (
          <div className="bg-white rounded-2xl overflow-hidden shadow-lg border border-gray-200 animate-fade-in">
            <div className="relative">
              <img src={processed.analysisImage} alt="Crop Preview" className="w-full h-64 sm:h-96 object-cover" />
              {!isAnalyzing && (
                <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center text-[10px] text-white font-bold border border-white/20">
                  <Zap className="h-3 w-3 mr-1.5 text-yellow-400" />
                  DATA SAVER: {Math.round(processed.metadata.compressedSize)}KB (Reduced {processed.metadata.reduction}%)
                </div>
              )}
              {!isAnalyzing && (
                <button onClick={clearImage} className="absolute top-4 right-4 bg-white/90 hover:bg-white p-3 rounded-full text-gray-700 shadow-md transition-colors"><X className="h-6 w-6" /></button>
              )}
              {isAnalyzing && (
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center backdrop-blur-sm">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mb-4"></div>
                  <p className="text-white font-medium animate-pulse">{t.analyzing}</p>
                </div>
              )}
            </div>
            {!isAnalyzing && (
              <div className="p-6 bg-white">
                <div className="mb-4">
                  <label htmlFor="plantType" className="block text-sm font-medium text-gray-700 mb-1">{t.cropName}</label>
                  <div className="relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Sprout className="h-5 w-5 text-gray-400" /></div>
                    <input type="text" id="plantType" className="focus:ring-agri-500 focus:border-agri-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md py-3 border" placeholder={t.cropPlaceholder} value={userPlantType} onChange={(e) => setUserPlantType(e.target.value)} />
                  </div>
                </div>
                <button onClick={handleAnalyzeClick} className="w-full flex justify-center items-center px-6 py-4 border border-transparent text-lg font-medium rounded-xl shadow-sm text-white bg-agri-600 hover:bg-agri-700 active:bg-agri-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-agri-500 transition-colors active:scale-98 transform">{t.analyzeBtn}</button>
              </div>
            )}
          </div>
        ) : (
          <div onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} className={`relative border-2 border-dashed rounded-2xl p-6 sm:p-12 text-center transition-all duration-200 ${isDragging ? 'border-agri-500 bg-agri-50' : 'border-gray-300 hover:border-agri-400 hover:bg-gray-50'}`}>
            <div className="flex justify-center mb-4"><div className="bg-agri-100 p-4 rounded-full"><Upload className="h-8 w-8 text-agri-600" /></div></div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{t.uploadTitle}</h3>
            <p className="text-gray-500 mb-6 max-w-sm mx-auto">{t.uploadDesc}<br/><span className="text-xs text-gray-400 mt-2 block">{t.supportedFormats}</span></p>
            <div className="flex flex-col sm:flex-row justify-center gap-4 mb-6">
              <label className="cursor-pointer flex-1 sm:flex-none inline-flex items-center justify-center px-6 py-4 border border-transparent text-base font-medium rounded-xl shadow-sm text-white bg-agri-600 hover:bg-agri-700 active:bg-agri-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-agri-500 transition-all active:scale-95"><ImageIcon className="h-5 w-5 mr-2" />{t.selectFile}<input type="file" className="hidden" accept="image/*" onChange={handleFileInput} /></label>
              <label className="cursor-pointer flex-1 sm:flex-none inline-flex items-center justify-center px-6 py-4 border border-gray-300 text-base font-medium rounded-xl shadow-sm text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-agri-500 transition-all active:scale-95"><Camera className="h-5 w-5 mr-2" />{t.takePhoto}<input type="file" className="hidden" accept="image/*" capture="environment" onChange={handleFileInput} /></label>
            </div>
            <button onClick={() => setIsGuideOpen(true)} className="inline-flex items-center text-sm text-agri-600 hover:text-agri-800 font-medium transition-colors"><Info className="h-4 w-4 mr-1.5" />{t.howToTake}</button>
          </div>
        )}
      </div>
    </>
  );
};

export default ImageUpload;
