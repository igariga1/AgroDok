
import { GoogleGenAI, Type, Schema, Chat } from "@google/genai";
import { DiseaseAnalysis, Language } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  yo: "Yoruba",
  ha: "Hausa",
  ig: "Igbo"
};

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    plantName: { type: Type.STRING, description: "The common name of the crop or plant." },
    isHealthy: { type: Type.BOOLEAN, description: "True if the plant shows no signs of disease or pests." },
    diseaseName: { type: Type.STRING, description: "The specific name of the pathology or pest, or 'None' if healthy." },
    confidenceScore: { type: Type.NUMBER, description: "Confidence score between 0 and 100." },
    severity: { 
      type: Type.STRING, 
      enum: ['low', 'medium', 'high', 'critical', 'none'],
      description: "The severity of the infection." 
    },
    symptoms: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of visual symptoms observed."
    },
    causes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Potential pathogens (fungi, bacteria, virus) or environmental causes."
    },
    treatments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, enum: ['chemical', 'biological', 'cultural'] },
          title: { type: Type.STRING },
          description: { type: Type.STRING }
        }
      }
    },
    preventativeMeasures: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    technicalAnalysis: {
      type: Type.STRING,
      description: "A deeper technical explanation suitable for an agronomist."
    },
    followUpQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Three short, relevant questions a farmer might ask about this specific diagnosis."
    }
  },
  required: ["plantName", "isHealthy", "confidenceScore", "severity", "treatments", "technicalAnalysis"],
};

export const analyzeCropImage = async (base64Image: string, userPlantType?: string, language: Language = 'en'): Promise<DiseaseAnalysis> => {
  try {
    const modelId = 'gemini-3-pro-preview'; 
    const targetLang = LANGUAGE_NAMES[language];

    let promptText = `You are a Senior Plant Pathologist and Data Scientist with 20 years of experience in agricultural computer vision. 
    Analyze the provided image of a crop/plant.`;

    if (userPlantType) {
      promptText += `\n\nCONTEXT: The user has identified this plant as: "${userPlantType}". Use this as a prior.`;
    }

    promptText += `
    1. Identify species.
    2. Scan for signs of disease/pests.
    3. Classification using phytopathology nomenclature.
    4. Strict confidence score.
    
    TREATMENT PROTOCOLS:
       - CHEMICAL CONTROL (Ingredients, Dosage)
       - BIOLOGICAL CONTROL
       - CULTURAL PRACTICES

    CRITICAL: Provide string content in ${targetLang}. JSON keys in English.`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [{ inlineData: { mimeType: 'image/jpeg', data: base64Image } }, { text: promptText }],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.15, 
      },
    });

    return JSON.parse(response.text || "{}") as DiseaseAnalysis;
  } catch (error) {
    console.error("Analysis failed:", error);
    throw error;
  }
};

export const createChatSession = (analysis: DiseaseAnalysis | null, language: Language): Chat => {
  let systemInstruction = `You are an expert agricultural advisor. Respond in ${LANGUAGE_NAMES[language]}. Keep answers practical and concise.`;

  if (analysis) {
    systemInstruction += ` Context: Diagnosis for ${analysis.plantName} which is ${analysis.diseaseName || 'Healthy'}.`;
  }

  return ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: { systemInstruction }
  });
};
