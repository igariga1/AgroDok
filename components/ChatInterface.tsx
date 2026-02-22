
import React, { useState, useEffect, useRef } from 'react';
import { Chat } from "@google/genai";
import { createChatSession } from '../services/geminiService';
import { DiseaseAnalysis, Language, ChatMessage } from '../types';
import { translations } from '../services/translations';
import { Send, X, Bot, Loader2, Sparkles } from 'lucide-react';

interface ChatInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: DiseaseAnalysis | null;
  language: Language;
  messages: ChatMessage[];
  onMessagesChange: (msgs: ChatMessage[]) => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ isOpen, onClose, analysis, language, messages, onMessagesChange }) => {
  const [input, setInput] = useState("");
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevAnalysisRef = useRef<DiseaseAnalysis | null>(null);
  
  const t = translations[language];

  // Initialize or Reset Chat Session
  useEffect(() => {
    const analysisChanged = analysis !== prevAnalysisRef.current;
    
    if (analysisChanged) {
      const session = createChatSession(analysis, language);
      setChatSession(session);
      
      if (messages.length === 0) {
        // Fix: Explicitly type the initial message to match ChatMessage role union type
        const initialMsg: ChatMessage = {
          id: 'init',
          role: 'model' as const,
          text: analysis ? t.chatWelcome : t.chatWelcomeGeneric,
          timestamp: Date.now()
        };
        onMessagesChange([initialMsg]);
      }
      
      prevAnalysisRef.current = analysis;
    }
  }, [analysis, language, t.chatWelcome, t.chatWelcomeGeneric, messages.length, onMessagesChange]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || !chatSession || isLoading) return;

    // Fix: Explicitly type userMsg and cast role to avoid widening from 'user' to string
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user' as const, text: text, timestamp: Date.now() };
    const currentMsgs: ChatMessage[] = [...messages, userMsg];
    onMessagesChange(currentMsgs);
    setIsLoading(true);

    try {
      const resultStream = await chatSession.sendMessageStream({ message: text });
      const botMsgId = (Date.now() + 1).toString();
      let fullText = "";

      // Fix: Explicitly type placeholderMsgs and cast role to avoid widening from 'model' to string
      const placeholderMsgs: ChatMessage[] = [...currentMsgs, { id: botMsgId, role: 'model' as const, text: "", timestamp: Date.now() }];
      onMessagesChange(placeholderMsgs);

      for await (const chunk of resultStream) {
        fullText += chunk.text || "";
        onMessagesChange(placeholderMsgs.map(msg => msg.id === botMsgId ? { ...msg, text: fullText } : msg));
      }
    } catch (error) {
      console.error("Chat failed", error);
      onMessagesChange([...currentMsgs, { id: Date.now().toString(), role: 'model' as const, text: "I'm having trouble connecting right now. Please check your internet.", timestamp: Date.now() }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = () => { sendMessage(input.trim()); setInput(""); };
  const handleChipClick = (question: string) => { sendMessage(question); };
  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } };

  return (
    <>
      <div className={`fixed inset-0 z-[90] bg-black/50 transition-opacity duration-300 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={onClose} />
      <div className={`fixed inset-x-0 bottom-0 z-[100] max-w-lg mx-auto w-full bg-white rounded-t-2xl shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`} style={{ height: '85vh', maxHeight: '800px' }}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-agri-600 rounded-t-2xl text-white">
          <div className="flex items-center"><Bot className="h-6 w-6 mr-2" /><div><h3 className="font-bold text-sm sm:text-base">{t.chatTitle}</h3><p className="text-xs text-agri-100 opacity-90">{analysis ? `Context: ${analysis.plantName}` : 'General Advisor'}</p></div></div>
          <button onClick={onClose} className="p-2 hover:bg-agri-700 rounded-full transition-colors"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${msg.role === 'user' ? 'bg-agri-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'}`}><p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p></div>
            </div>
          ))}
          {messages.length === 1 && analysis?.followUpQuestions && (
             <div className="flex flex-col gap-2 animate-fade-in"><p className="text-xs text-gray-500 ml-2 font-medium flex items-center"><Sparkles className="h-3 w-3 mr-1 text-agri-500" />{t.suggestedQuestions}</p>
               <div className="flex flex-wrap gap-2">{analysis.followUpQuestions.map((q, idx) => (<button key={idx} onClick={() => handleChipClick(q)} disabled={isLoading} className="text-sm bg-agri-50 text-agri-700 border border-agri-200 px-3 py-2 rounded-full hover:bg-agri-100 transition-colors text-left">{q}</button>))}</div>
             </div>
          )}
          {isLoading && messages.length > 0 && messages[messages.length - 1].role === 'user' && (<div className="flex justify-start"><div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm"><Loader2 className="h-5 w-5 text-agri-600 animate-spin" /></div></div>)}
          <div ref={messagesEndRef} />
        </div>
        <div className="px-4 py-2 bg-yellow-50 border-t border-yellow-100 text-center"><p className="text-[10px] text-yellow-800 font-medium">{t.chatDisclaimer}</p></div>
        <div className="p-4 bg-white border-t border-gray-200 pb-safe">
          <div className="flex items-center gap-2">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder={t.typeMessage} className="flex-1 border border-gray-300 rounded-full px-4 py-3 focus:outline-none focus:ring-2 focus:ring-agri-500 focus:border-transparent text-sm" disabled={isLoading} />
            <button onClick={handleSend} disabled={!input.trim() || isLoading} className="bg-agri-600 text-white p-3 rounded-full hover:bg-agri-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"><Send className="h-5 w-5" /></button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ChatInterface;
