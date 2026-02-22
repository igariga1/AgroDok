
export enum AnalysisStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export type Language = 'en' | 'yo' | 'ha' | 'ig';

export interface Treatment {
  type: 'chemical' | 'biological' | 'cultural';
  title: string;
  description: string;
}

export interface DiseaseAnalysis {
  plantName: string;
  isHealthy: boolean;
  diseaseName: string | null;
  confidenceScore: number; // 0 to 100
  severity: 'low' | 'medium' | 'high' | 'critical' | 'none';
  symptoms: string[];
  causes: string[];
  treatments: Treatment[];
  preventativeMeasures: string[];
  technicalAnalysis: string; // Expert jargon for the "Data Scientist" view
  followUpQuestions?: string[]; // Context-aware suggested questions
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  imageUrl: string; // Thumbnail
  analysisImageUrl?: string; // High-res version for viewing (Fix B3)
  imageHash?: string; // For deduplication (Fix B1)
  analysis: DiseaseAnalysis;
  status: 'detected' | 'treated' | 'resolved';
  isSynced?: boolean; // track if saved to cloud
}

export interface WeatherData {
  current: {
    temperature: number;
    humidity: number;
    windSpeed: number;
    weatherCode: number;
    isDay: boolean;
  };
  daily: {
    time: string[];
    weatherCode: number[];
    maxTemp: number[];
    minTemp: number[];
    rainProb: number[];
  };
  location: {
    latitude: number;
    longitude: number;
    name?: string;
  }
}

export interface UserProfile {
  id?: string;
  userName: string;
  farmName: string;
  location: string;
  latitude?: number;
  longitude?: number;
  joinedDate: number;
  farmSize?: string;
  soilType?: string;
  irrigationType?: string;
  farmingMethod?: string;
  mainCrops?: string;
  totalBytesSaved?: number; // Track bandwidth efficiency (Fix B2)
}

export interface LocationSearchResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
