import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR
});

export interface GenerateImageOptions {
  celebrityName: string;
  style: string;
  background: string;
  lighting: string;
  quality: string;
}

export async function generateCelebritySelfiePng(options: GenerateImageOptions) {
  const { celebrityName, style, background, lighting, quality } = options;
  
  const locationMap: { [key: string]: string } = {
    "Détecter automatiquement": "busy street at night with neon lights",
    "Stade de football": "football stadium",
    "Concert": "concert venue",
    "Tapis rouge": "red carpet event",
  };
  
  const location = locationMap[background] || background;
  let prompt: string;
  
  if (style === "Ascenseur") {
    const lightingDesc = lighting === "Naturel" ? "natural soft lighting from above" : 
                         lighting === "Studio" ? "bright professional LED lights from above" :
                         "dim moody night lighting with subtle overhead lights";
    prompt = `Create a realistic photo taken from a ceiling camera perspective in a modern elevator with metallic walls. Shot from directly above looking down (bird's eye view angle), showing two people standing side by side in the elevator. One person is a regular individual with an everyday appearance wearing urban streetwear (puffer jacket, hoodie, or trendy outfit), and ${celebrityName} stands next to them, also in stylish urban clothing. The elevator floor is visible below them, and the metallic elevator walls create a sleek modern atmosphere. The lighting is ${lightingDesc}. Both people are looking up at the camera naturally.`;
  } else {
    prompt = `Take an extremely ordinary iPhone selfie. The main character is a regular person with an everyday appearance, and ${celebrityName} stands next to them, both caught in a casual moment. The background shows a lively ${location} at night, with neon lights. Style: ${style}, Lighting: ${lighting}`;
  }

  const response = await openai.images.generate({
    model: "dall-e-3",
    prompt: prompt,
    n: 1,
    size: quality === "4K" ? "1792x1024" : "1024x1024",
    quality: quality === "Standard" ? "standard" : "hd",
    response_format: "url"
  });

  return { url: response.data?.[0]?.url || "" };
}

export async function downloadImageAsBlob(imageUrl: string): Promise<Buffer> {
  const response = await fetch(imageUrl);
  if (!response.ok) throw new Error(`Failed to download image: ${response.statusText}`);
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}