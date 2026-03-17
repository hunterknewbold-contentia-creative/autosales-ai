import { GoogleGenAI, ThinkingLevel, Type, Modality } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// 1. Audio Transcription
export async function transcribeAudio(base64Audio: string): Promise<string> {
  const mimeType = base64Audio.split(';')[0].split(':')[1];
  const data = base64Audio.split(',')[1];
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        parts: [
          { inlineData: { data, mimeType } },
          { text: 'Transcribe this audio accurately.' }
        ]
      }
    ]
  });
  return response.text || '';
}

// 2. Generate Listing (Complex Task - Thinking Mode)
export async function generateListing(
  vehicleData: any, 
  textNotes: string, 
  images: string[], 
  video: string | null,
  transcription: string | null
) {
  const parts: any[] = [];
  
  // Add images
  images.forEach(img => {
    const mimeType = img.split(';')[0].split(':')[1];
    const data = img.split(',')[1];
    parts.push({ inlineData: { data, mimeType } });
  });

  // Add video if present
  if (video) {
    const mimeType = video.split(';')[0].split(':')[1];
    const data = video.split(',')[1];
    parts.push({ inlineData: { data, mimeType } });
  }

  // Add prompt
  const prompt = `
    You are an expert Automotive Sales AI, master SEO Copywriter, and Data Extraction Specialist.
    
    Vehicle Data:
    Make: ${vehicleData.make}
    Model: ${vehicleData.model}
    Year: ${vehicleData.year}
    Mileage: ${vehicleData.mileage}
    Condition: ${vehicleData.condition}
    
    Text Notes: ${textNotes}
    ${transcription ? `Voice Transcription: ${transcription}` : ''}
    
    Analyze the provided images and video (if any) to identify features, condition, and potential issues.
    Extract precisely: Make, Model, Year, Trim, and Mileage.
    Categorize mechanical condition.
    Identify key selling points.
    Identify and log any disclosed damages or mechanical issues.
    
    Generate a listing following these rules:
    - Title: Catchy, keyword-rich (max 70 chars).
    - Hook: 1-2 sentence opening.
    - Description: Categorized by Exterior, Interior, Performance. Enthusiastic but factual.
    - Features: Bulleted list of top 5-7 desirable features.
    - Disclosure: Polite, professional disclosure of flaws.
    - SEO: 10-15 search tags, concise meta description.
    
    Return ONLY valid JSON matching the requested schema.
  `;
  
  parts.push({ text: prompt });

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: [{ parts }],
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          vehicle_data: {
            type: Type.OBJECT,
            properties: {
              year: { type: Type.STRING },
              make: { type: Type.STRING },
              model: { type: Type.STRING },
              trim: { type: Type.STRING },
              mileage: { type: Type.NUMBER },
              condition: { type: Type.STRING }
            }
          },
          listing: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              hook: { type: Type.STRING },
              description_body: { type: Type.STRING },
              top_features: { type: Type.ARRAY, items: { type: Type.STRING } },
              condition_disclosure: { type: Type.STRING }
            }
          },
          seo: {
            type: Type.OBJECT,
            properties: {
              search_tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              meta_description: { type: Type.STRING }
            }
          },
          photo_guidance: { type: Type.STRING }
        }
      }
    }
  });

  return JSON.parse(response.text || '{}');
}

// 3. Generate Speech (TTS)
export async function generateSpeech(text: string): Promise<string | null> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-preview-tts',
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Puck' }
        }
      }
    }
  });
  
  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return base64Audio ? `data:audio/mp3;base64,${base64Audio}` : null;
}

// 4. Chatbot (Market Intelligence)
export async function chatWithMarketIntelligence(message: string, useSearch: boolean, useMaps: boolean) {
  const tools: any[] = [];
  let model = 'gemini-3.1-pro-preview'; // Default for complex chat
  
  if (useSearch) {
    tools.push({ googleSearch: {} });
    model = 'gemini-3-flash-preview'; // Required for search
  } else if (useMaps) {
    tools.push({ googleMaps: {} });
    model = 'gemini-2.5-flash'; // Required for maps
  }

  const response = await ai.models.generateContent({
    model,
    contents: message,
    config: {
      tools: tools.length > 0 ? tools : undefined,
      systemInstruction: "You are an expert Automotive Sales Assistant. Help the user analyze market trends, find competitors, or answer general automotive questions."
    }
  });
  
  return {
    text: response.text,
    grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks
  };
}

// 5. Fast AI Response (e.g., quick summary)
export async function fastSummary(text: string) {
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite-preview',
    contents: `Summarize this quickly: ${text}`
  });
  return response.text;
}
