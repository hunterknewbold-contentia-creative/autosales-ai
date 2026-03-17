import React, { useState } from 'react';
import { Play, Pause, Save, CheckCircle2, Volume2, Loader2, RefreshCw } from 'lucide-react';
import { generateListing, generateSpeech, transcribeAudio } from '../services/geminiService';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface ListingGeneratorProps {
  formData: any;
  onComplete: () => void;
}

export default function ListingGenerator({ formData, onComplete }: ListingGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      let transcription = null;
      if (formData.audio) {
        transcription = await transcribeAudio(formData.audio);
      }
      
      const listingData = await generateListing(
        {
          make: formData.make,
          model: formData.model,
          year: formData.year,
          mileage: formData.mileage,
          condition: formData.condition
        },
        formData.textNotes,
        formData.images,
        formData.video,
        transcription
      );
      
      setResult(listingData);
    } catch (err: any) {
      console.error("Generation failed:", err);
      setError(err.message || "Failed to generate listing. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePlayAudio = async () => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
      audio.play();
      return;
    }

    if (!result) return;
    
    try {
      const textToRead = `${result.listing.title}. ${result.listing.hook} ${result.listing.description_body}`;
      const url = await generateSpeech(textToRead);
      if (url) {
        setAudioUrl(url);
        const audio = new Audio(url);
        setIsPlaying(true);
        audio.onended = () => setIsPlaying(false);
        audio.play();
      }
    } catch (err) {
      console.error("TTS failed:", err);
    }
  };

  const handleSave = async () => {
    if (!result || !auth.currentUser) return;
    setIsSaving(true);
    try {
      await addDoc(collection(db, 'listings'), {
        userId: auth.currentUser.uid,
        vehicleData: result.vehicle_data,
        listing: result.listing,
        seo: result.seo,
        photoGuidance: result.photo_guidance || '',
        createdAt: serverTimestamp()
      });
      onComplete();
    } catch (err) {
      console.error("Save failed:", err);
      alert("Failed to save listing to database.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!result && !isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl shadow-sm border border-zinc-200 text-center">
        <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-4">
          <RefreshCw className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-semibold text-zinc-900 mb-2">Ready to Generate</h3>
        <p className="text-zinc-500 mb-6 max-w-md">
          Our AI will analyze your images, video, and notes to create a high-converting, SEO-optimized marketplace listing.
        </p>
        <button
          onClick={handleGenerate}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-8 rounded-xl transition-colors shadow-sm"
        >
          Start AI Analysis
        </button>
      </div>
    );
  }

  if (isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl shadow-sm border border-zinc-200 text-center">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
        <h3 className="text-xl font-semibold text-zinc-900 mb-2">Analyzing Vehicle Data...</h3>
        <p className="text-zinc-500">
          Using Gemini 3.1 Pro with High Thinking Level to extract features, assess condition, and write compelling copy.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 text-red-700 rounded-2xl border border-red-200">
        <h3 className="font-semibold mb-2">Error Generating Listing</h3>
        <p>{error}</p>
        <button 
          onClick={handleGenerate}
          className="mt-4 px-4 py-2 bg-red-100 hover:bg-red-200 rounded-lg font-medium transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 overflow-hidden">
      <div className="p-6 border-b border-zinc-200 bg-zinc-50 flex justify-between items-center">
        <h2 className="text-xl font-semibold text-zinc-900 flex items-center gap-2">
          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
          Generated Listing
        </h2>
        <div className="flex gap-3">
          <button
            onClick={handlePlayAudio}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {isPlaying ? 'Playing...' : 'Read Aloud'}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-70"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save to Database
          </button>
        </div>
      </div>

      <div className="p-6 space-y-8">
        <div>
          <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-2">Title</h3>
          <p className="text-2xl font-bold text-zinc-900">{result.listing.title}</p>
        </div>

        <div>
          <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-2">Hook</h3>
          <p className="text-lg text-zinc-700 italic border-l-4 border-indigo-200 pl-4 py-1">
            "{result.listing.hook}"
          </p>
        </div>

        <div>
          <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-2">Description</h3>
          <div className="prose prose-zinc max-w-none">
            <p className="whitespace-pre-wrap text-zinc-700 leading-relaxed">
              {result.listing.description_body}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-3">Top Features</h3>
            <ul className="space-y-2">
              {result.listing.top_features.map((feature: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2">
                  <div className="mt-1 w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0" />
                  <span className="text-zinc-700">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-2">Condition Disclosure</h3>
              <p className="text-zinc-700 bg-amber-50 p-4 rounded-xl border border-amber-100">
                {result.listing.condition_disclosure}
              </p>
            </div>
            
            <div>
              <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-2">SEO Tags</h3>
              <div className="flex flex-wrap gap-2">
                {result.seo.search_tags.map((tag: string, idx: number) => (
                  <span key={idx} className="px-2.5 py-1 bg-zinc-100 text-zinc-600 rounded-md text-xs font-medium">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
