import React from 'react';
import { Language } from '../types';
import { translations } from '../services/translations';
import { X, Check, Camera, Image, CheckCircle, XCircle } from 'lucide-react';

interface CameraGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

const CameraGuideModal: React.FC<CameraGuideModalProps> = ({ isOpen, onClose, language }) => {
  const t = translations[language];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-gray-600 bg-opacity-75 transition-opacity" 
          aria-hidden="true" 
          onClick={onClose}
        ></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        {/* Modal Panel */}
        <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full">
          
          {/* Header */}
          <div className="bg-agri-600 px-4 py-4 sm:px-6 flex justify-between items-center">
            <h3 className="text-lg leading-6 font-bold text-white flex items-center">
              <Camera className="h-5 w-5 mr-2" />
              {t.cameraTipsTitle}
            </h3>
            <button onClick={onClose} className="bg-agri-700 rounded-full p-1 hover:bg-agri-500 text-white focus:outline-none">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <p className="text-sm text-gray-600 mb-6 text-center">
              {t.cameraTipsDesc}
            </p>

            <div className="space-y-6">
              
              {/* The Good */}
              <div className="bg-green-50 border border-green-100 rounded-xl p-4">
                <h4 className="flex items-center text-green-800 font-bold mb-3 uppercase text-xs tracking-wider">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Do
                </h4>
                <ul className="space-y-3">
                  <li className="flex items-start text-sm text-gray-700">
                    <span className="flex-shrink-0 h-5 w-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center text-xs mr-3 mt-0.5">1</span>
                    {t.tipGood1}
                  </li>
                  <li className="flex items-start text-sm text-gray-700">
                    <span className="flex-shrink-0 h-5 w-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center text-xs mr-3 mt-0.5">2</span>
                    {t.tipGood2}
                  </li>
                  <li className="flex items-start text-sm text-gray-700">
                    <span className="flex-shrink-0 h-5 w-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center text-xs mr-3 mt-0.5">3</span>
                    {t.tipGood3}
                  </li>
                </ul>
              </div>

              {/* The Bad */}
              <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                 <h4 className="flex items-center text-red-800 font-bold mb-3 uppercase text-xs tracking-wider">
                  <XCircle className="h-4 w-4 mr-2" />
                  Don't
                </h4>
                <ul className="space-y-3">
                  <li className="flex items-start text-sm text-gray-700">
                    <X className="flex-shrink-0 h-5 w-5 text-red-400 mr-3 mt-0.5" />
                    {t.tipBad1}
                  </li>
                  <li className="flex items-start text-sm text-gray-700">
                     <X className="flex-shrink-0 h-5 w-5 text-red-400 mr-3 mt-0.5" />
                    {t.tipBad2}
                  </li>
                  <li className="flex items-start text-sm text-gray-700">
                     <X className="flex-shrink-0 h-5 w-5 text-red-400 mr-3 mt-0.5" />
                    {t.tipBad3}
                  </li>
                </ul>
              </div>

            </div>
          </div>

          <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              className="w-full inline-flex justify-center rounded-xl border border-transparent shadow-sm px-4 py-3 bg-agri-600 text-base font-medium text-white hover:bg-agri-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-agri-500 sm:ml-3 sm:w-auto sm:text-sm"
              onClick={onClose}
            >
              {t.gotIt}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CameraGuideModal;