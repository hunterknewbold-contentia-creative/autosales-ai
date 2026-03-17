import React, { useState, useRef } from 'react';
import { Camera, Mic, Type, SlidersHorizontal, Upload, X, Loader2 } from 'lucide-react';

interface VehicleFormProps {
  onSubmit: (data: any) => void;
  isLoading: boolean;
}

export default function VehicleForm({ onSubmit, isLoading }: VehicleFormProps) {
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [mileage, setMileage] = useState(50000);
  const [condition, setCondition] = useState('Good');
  const [textNotes, setTextNotes] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);
  const [audio, setAudio] = useState<string | null>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImages(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setVideo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e: BlobEvent) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          setAudio(reader.result as string);
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      make,
      model,
      year,
      mileage,
      condition,
      textNotes,
      images,
      video,
      audio
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
      <div className="space-y-6">
        <h2 className="text-xl font-semibold text-zinc-900 flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-indigo-600" />
          Vehicle Details
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Make</label>
            <input 
              type="text" 
              value={make} 
              onChange={e => setMake(e.target.value)}
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              placeholder="e.g. Toyota"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Model</label>
            <input 
              type="text" 
              value={model} 
              onChange={e => setModel(e.target.value)}
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              placeholder="e.g. Camry"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Year: {year}
          </label>
          <input 
            type="range" 
            min="1990" 
            max={new Date().getFullYear() + 1} 
            value={year} 
            onChange={e => setYear(parseInt(e.target.value))}
            className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Mileage: {mileage.toLocaleString()} miles
          </label>
          <input 
            type="range" 
            min="0" 
            max="300000" 
            step="1000"
            value={mileage} 
            onChange={e => setMileage(parseInt(e.target.value))}
            className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Condition: {condition}
          </label>
          <input 
            type="range" 
            min="1" 
            max="4" 
            value={condition === 'Needs Work' ? 1 : condition === 'Fair' ? 2 : condition === 'Good' ? 3 : 4} 
            onChange={e => {
              const val = parseInt(e.target.value);
              setCondition(val === 1 ? 'Needs Work' : val === 2 ? 'Fair' : val === 3 ? 'Good' : 'Excellent');
            }}
            className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
          <div className="flex justify-between text-xs text-zinc-500 mt-1">
            <span>Needs Work</span>
            <span>Fair</span>
            <span>Good</span>
            <span>Excellent</span>
          </div>
        </div>
      </div>

      <div className="space-y-6 pt-6 border-t border-zinc-200">
        <h2 className="text-xl font-semibold text-zinc-900 flex items-center gap-2">
          <Type className="w-5 h-5 text-indigo-600" />
          Inspection Notes
        </h2>
        
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">Text Notes</label>
          <textarea 
            value={textNotes} 
            onChange={e => setTextNotes(e.target.value)}
            className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none min-h-[100px]"
            placeholder="Enter detailed inspection notes, features, and any damage..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-2">Voice Notes</label>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                isRecording 
                  ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              <Mic className={`w-4 h-4 ${isRecording ? 'animate-pulse' : ''}`} />
              {isRecording ? 'Stop Recording' : 'Record Voice Note'}
            </button>
            {audio && <span className="text-sm text-emerald-600 font-medium">Audio recorded</span>}
          </div>
        </div>
      </div>

      <div className="space-y-6 pt-6 border-t border-zinc-200">
        <h2 className="text-xl font-semibold text-zinc-900 flex items-center gap-2">
          <Camera className="w-5 h-5 text-indigo-600" />
          Media
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">Images</label>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-zinc-300 border-dashed rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-6 h-6 mb-2 text-zinc-500" />
                  <p className="text-sm text-zinc-500"><span className="font-semibold">Click to upload</span> images</p>
                </div>
                <input type="file" className="hidden" multiple accept="image/*" onChange={handleImageUpload} />
              </label>
            </div>
            {images.length > 0 && (
              <div className="flex gap-2 mt-2 overflow-x-auto pb-2">
                {images.map((img, idx) => (
                  <div key={idx} className="relative flex-shrink-0">
                    <img src={img} alt={`Upload ${idx}`} className="w-16 h-16 object-cover rounded-md border border-zinc-200" />
                    <button 
                      type="button"
                      onClick={() => setImages(images.filter((_, i) => i !== idx))}
                      className="absolute -top-2 -right-2 bg-white rounded-full shadow-sm border border-zinc-200 p-0.5"
                    >
                      <X className="w-3 h-3 text-zinc-500" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">Video (Optional)</label>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-zinc-300 border-dashed rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-6 h-6 mb-2 text-zinc-500" />
                  <p className="text-sm text-zinc-500"><span className="font-semibold">Click to upload</span> video</p>
                </div>
                <input type="file" className="hidden" accept="video/*" onChange={handleVideoUpload} />
              </label>
            </div>
            {video && <p className="text-sm text-emerald-600 mt-2 font-medium">Video uploaded successfully</p>}
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-zinc-200">
        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-xl transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Generating Listing...
            </>
          ) : (
            'Generate SEO Listing'
          )}
        </button>
      </div>
    </form>
  );
}
