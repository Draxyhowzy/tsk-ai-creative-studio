
import { GoogleGenAI } from "@google/genai";

const IMAGE_MODEL = 'gemini-2.5-flash-image';
const TEXT_MODEL = 'gemini-3-flash-preview';

export const enhancePrompt = async (prompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: `Enhance this image generation prompt to be more descriptive, artistic, and detailed. Provide ONLY the enhanced prompt text, no explanations. 
      Original Prompt: "${prompt}"`,
      config: {
        maxOutputTokens: 200,
        temperature: 0.8,
      }
    });

    return response.text?.trim() || prompt;
  } catch (error) {
    console.error("Prompt Enhancement Error:", error);
    return prompt;
  }
};

export const generateImage = async (prompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Gemini Image Generation Error:", error);
    throw error;
  }
};

export const editImageWithAI = async (base64Image: string, prompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const base64Data = base64Image.split(',')[1] || base64Image;

  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: 'image/png'
            }
          },
          { text: prompt }
        ]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No edited image data found");
  } catch (error) {
    console.error("Gemini Image Editing Error:", error);
    throw error;
  }
};

export const blendImagesWithAI = async (baseImage: string, overlayImage: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const base64Base = baseImage.split(',')[1] || baseImage;
  const base64Overlay = overlayImage.split(',')[1] || overlayImage;

  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Base,
              mimeType: 'image/png'
            }
          },
          {
            inlineData: {
              data: base64Overlay,
              mimeType: 'image/png'
            }
          },
          { 
            text: "Create a single cohesive scene by blending elements from both images. Use the first image as the environment and seamlessly integrate the subjects or elements from the second image into it. Match the lighting, shadows, colors, and artistic style of the base image so it looks like a professional composite. Ensure the final result is a single, unified masterpiece." 
          }
        ]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No blended image data found");
  } catch (error) {
    console.error("Gemini Blending Error:", error);
    throw error;
  }
};
