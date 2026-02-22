
import React, { useState, useEffect } from 'react';
import { UserProfile, Language } from '../types';
import { X, User, MapPin, Tractor, Save, Sprout, Droplets, Briefcase, Wheat, Navigation, Loader2 } from 'lucide-react';
import { translations } from '../services/translations';
import { getDeviceLocation } from '../services/weatherService';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  onSave: (profile: UserProfile) => void;
  language: Language;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, profile, onSave, language }) => {
  const [formData, setFormData] = useState<UserProfile>({
    userName: '',
    farmName: '',
    location: '',
    joinedDate: Date.now(),
    farmSize: '',
    soilType: '',
    irrigationType: '',
    farmingMethod: '',
    mainCrops: '',
    latitude: undefined,
    longitude: undefined
  });
  const [isLocating, setIsLocating] = useState(false);
  const t = translations[language];

  useEffect(() => {
    if (isOpen) {
      if (profile) {
        setFormData({
            ...profile,
            farmSize: profile.farmSize || '',
            soilType: profile.soilType || '',
            irrigationType: profile.irrigationType || '',
            farmingMethod: profile.farmingMethod || '',
            mainCrops: profile.mainCrops || '',
            latitude: profile.latitude,
            longitude: profile.longitude
        });
      } else {
        setFormData({
            userName: '',
            farmName: '',
            location: '',
            joinedDate: Date.now(),
            farmSize: '',
            soilType: '',
            irrigationType: '',
            farmingMethod: '',
            mainCrops: '',
            latitude: undefined,
            longitude: undefined
        });
      }
    }
  }, [isOpen, profile]);

  const handleDetectLocation = async () => {
    setIsLocating(true);
    try {
      const loc = await getDeviceLocation();
      setFormData(prev => ({
        ...prev,
        latitude: loc.lat,
        longitude: loc.lon
      }));
      
      // Attempt reverse geocoding to fill location name automatically
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${loc.lat}&lon=${loc.lon}&zoom=10`);
        const data = await response.json();
        if (data && data.display_name) {
          const name = data.address.city || data.address.town || data.address.village || data.address.county || data.display_name.split(',')[0];
          setFormData(prev => ({ ...prev, location: name }));
        }
      } catch (e) {
        console.warn("Reverse geocoding failed, user can still enter town manually.");
      }
    } catch (err) {
      alert(t.locationHint + " - Please allow GPS access.");
    } finally {
      setIsLocating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={onClose}></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full">
          <div className="bg-agri-600 px-4 py-5 sm:px-6 flex justify-between items-center">
            <h3 className="text-lg leading-6 font-medium text-white flex items-center">
              <User className="h-5 w-5 mr-2" />
              {t.profileSettings}
            </h3>
            <button onClick={onClose} className="bg-agri-700 rounded-full p-1 hover:bg-agri-500 text-white focus:outline-none">
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="space-y-6">
              
              <div className="border-b border-gray-100 pb-4 space-y-4">
                  <div>
                    <label htmlFor="userName" className="block text-sm font-medium text-gray-700">
                      {t.farmerName}
                    </label>
                    <div className="mt-1 relative rounded-md shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="userName"
                        required
                        className="focus:ring-agri-500 focus:border-agri-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md py-2 border text-gray-900 bg-white"
                        placeholder="John Doe"
                        value={formData.userName}
                        onChange={(e) => setFormData({...formData, userName: e.target.value})}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="farmName" className="block text-sm font-medium text-gray-700">
                      {t.farmNameLabel}
                    </label>
                    <div className="mt-1 relative rounded-md shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Tractor className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="farmName"
                        required
                        className="focus:ring-agri-500 focus:border-agri-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md py-2 border text-gray-900 bg-white"
                        placeholder="Green Valley Acres"
                        value={formData.farmName}
                        onChange={(e) => setFormData({...formData, farmName: e.target.value})}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label htmlFor="location" className="block text-sm font-medium text-gray-700">
                        {t.regionLocation}
                      </label>
                      <button 
                        type="button"
                        onClick={handleDetectLocation}
                        disabled={isLocating}
                        className="text-xs font-bold text-agri-600 flex items-center hover:text-agri-800 disabled:opacity-50"
                      >
                        {isLocating ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Navigation className="h-3 w-3 mr-1" />}
                        {isLocating ? t.detectingLocation : t.detectLocation}
                      </button>
                    </div>
                    <div className="mt-1 relative rounded-md shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <MapPin className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="location"
                        required
                        className="focus:ring-agri-500 focus:border-agri-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md py-2 border text-gray-900 bg-white"
                        placeholder={t.locationPlaceholder}
                        value={formData.location}
                        onChange={(e) => setFormData({...formData, location: e.target.value})}
                      />
                    </div>
                    {formData.latitude && (
                      <p className="mt-1 text-[10px] text-gray-400 font-mono">
                        GPS: {formData.latitude.toFixed(4)}, {formData.longitude?.toFixed(4)}
                      </p>
                    )}
                  </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-gray-900 text-sm flex items-center">
                   <Briefcase className="h-4 w-4 mr-2 text-agri-600" />
                   {t.farmDetails}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                        <label htmlFor="mainCrops" className="block text-xs font-medium text-gray-700 mb-1">
                          {t.mainCropsLabel}
                        </label>
                        <div className="relative rounded-md shadow-sm">
                           <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                             <Wheat className="h-4 w-4 text-gray-400" />
                           </div>
                           <input
                            type="text"
                            id="mainCrops"
                            className="focus:ring-agri-500 focus:border-agri-500 block w-full pl-9 sm:text-sm border-gray-300 rounded-md py-2 border text-gray-900 bg-white"
                            placeholder={t.mainCropsHint}
                            value={formData.mainCrops}
                            onChange={(e) => setFormData({...formData, mainCrops: e.target.value})}
                          />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="farmSize" className="block text-xs font-medium text-gray-700 mb-1">
                          {t.farmSizeLabel}
                        </label>
                        <select
                          id="farmSize"
                          className="focus:ring-agri-500 focus:border-agri-500 block w-full sm:text-sm border-gray-300 rounded-md py-2 border text-gray-900 bg-white"
                          value={formData.farmSize}
                          onChange={(e) => setFormData({...formData, farmSize: e.target.value})}
                        >
                           <option value="">{t.selectOption}</option>
                           <option value="<1 acres">{t.sizeSubsistence}</option>
                           <option value="1-9 acres">{t.sizeSmallholder}</option>
                           <option value="10-19 acres">{t.sizeEmerging}</option>
                           <option value="20-39 acres">{t.sizeMediumScale}</option>
                           <option value="40+ acres">{t.sizeCommercial}</option>
                        </select>
                    </div>

                    <div>
                        <label htmlFor="farmingMethod" className="block text-xs font-medium text-gray-700 mb-1">
                          {t.farmingMethodLabel}
                        </label>
                         <select
                          id="farmingMethod"
                          className="focus:ring-agri-500 focus:border-agri-500 block w-full sm:text-sm border-gray-300 rounded-md py-2 border text-gray-900 bg-white"
                          value={formData.farmingMethod}
                          onChange={(e) => setFormData({...formData, farmingMethod: e.target.value})}
                        >
                           <option value="">{t.selectOption}</option>
                           <option value="Conventional">{t.methodConventional}</option>
                           <option value="Organic">{t.methodOrganic}</option>
                        </select>
                    </div>
                    
                    <div>
                        <label htmlFor="soilType" className="block text-xs font-medium text-gray-700 mb-1">
                          {t.soilTypeLabel}
                        </label>
                         <div className="relative rounded-md shadow-sm">
                           <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                             <Sprout className="h-4 w-4 text-gray-400" />
                           </div>
                           <select
                            id="soilType"
                            className="focus:ring-agri-500 focus:border-agri-500 block w-full pl-9 sm:text-sm border-gray-300 rounded-md py-2 border text-gray-900 bg-white"
                            value={formData.soilType}
                            onChange={(e) => setFormData({...formData, soilType: e.target.value})}
                          >
                             <option value="">{t.selectOption}</option>
                             <option value="Loam">{t.soilLoam}</option>
                             <option value="Clay">{t.soilClay}</option>
                             <option value="Sandy">{t.soilSandy}</option>
                          </select>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="irrigationType" className="block text-xs font-medium text-gray-700 mb-1">
                          {t.irrigationLabel}
                        </label>
                        <div className="relative rounded-md shadow-sm">
                           <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                             <Droplets className="h-4 w-4 text-gray-400" />
                           </div>
                           <select
                            id="irrigationType"
                            className="focus:ring-agri-500 focus:border-agri-500 block w-full pl-9 sm:text-sm border-gray-300 rounded-md py-2 border text-gray-900 bg-white"
                            value={formData.irrigationType}
                            onChange={(e) => setFormData({...formData, irrigationType: e.target.value})}
                          >
                             <option value="">{t.selectOption}</option>
                             <option value="Rain-fed">{t.irrigationRain}</option>
                             <option value="Manual">{t.irrigationManual}</option>
                             <option value="Drip/Sprinkler">{t.irrigationDrip}</option>
                          </select>
                        </div>
                    </div>
                </div>
              </div>

            </div>

            <div className="mt-8 sm:flex sm:flex-row-reverse">
              <button
                type="submit"
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-agri-600 text-base font-medium text-white hover:bg-agri-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-agri-500 sm:ml-3 sm:w-auto sm:text-sm"
              >
                <Save className="h-4 w-4 mr-2" />
                {t.saveProfile}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-agri-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
              >
                {t.cancel}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
