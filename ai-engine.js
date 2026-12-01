// AI Engine for Customer Support Agent
import { getFAQs, getSettings } from './storage.js';

// Global variable to hold developer debug telemetry
let latestDebugInfo = {
  prompt: 'None',
  response: 'None',
  confidence: 0,
  tokens: 0,
  timestamp: null,
  rawPayload: null
};

export function getLatestDebugInfo() {
  return latestDebugInfo;
}

/**
 * Analyzes the sentiment of a given message text.
 * Returns 'positive', 'frustrated', or 'neutral'.
 */
export function analyzeSentiment(text) {
  const lower = text.toLowerCase();
  
  const negativeWords = [
    'broken', 'terrible', 'sucks', 'hate', 'refund', 'angry', 'annoyed', 
    'fail', 'slow', 'useless', 'waste', 'disappointed', 'worst', 'horrible',
    'wrong', 'defect', 'cancel', 'charge', 'stolen', 'fraud', 'scam'
  ];
  
  const positiveWords = [
    'love', 'great', 'awesome', 'thanks', 'thank you', 'perfect', 'amazing', 
    'helpful', 'cool', 'excellent', 'super', 'wonderful', 'solved', 'appreciate'
  ];
  
  let score = 0;
  negativeWords.forEach(word => {
    if (lower.includes(word)) score -= 1;
  });
  positiveWords.forEach(word => {
    if (lower.includes(word)) score += 1;
  });
  
  if (score < 0) return 'frustrated';
  if (score > 0) return 'positive';
  return 'neutral';
}

/**
 * Generates an AI response based on the input text and conversation history.
 * If a Gemini API Key is present in settings, calls Gemini API.
 * Otherwise, falls back to a rules-based FAQ responder.
 */
export async function generateAIResponse(messageText, history) {
  const settings = getSettings();
  const apiKey = settings.apiKey;
  
  latestDebugInfo.prompt = messageText;
  latestDebugInfo.timestamp = new Date().toISOString();
  
  if (apiKey && apiKey.trim().length > 0) {
    try {
      const response = await generateGeminiResponse(messageText, history, settings);
      latestDebugInfo.response = response;
      latestDebugInfo.confidence = 100; // Real AI is fully context-aware
      latestDebugInfo.tokens = Math.round((messageText.length + response.length) / 3.8);
      return response;
    } catch (error) {
      console.error('Gemini API Error, falling back to local simulation:', error);
      const fallback = generateMockResponse(messageText, settings);
      latestDebugInfo.response = fallback + ' *(API Fallback)*';
      latestDebugInfo.confidence = 45;
      latestDebugInfo.tokens = Math.round((messageText.length + fallback.length) / 4);
      latestDebugInfo.rawPayload = { error: error.message };
      return fallback + ' *(Note: Local fallback active due to API issue)*';
    }
  } else {
    // Artificial delay to simulate thinking
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 800));
    const response = generateMockResponse(messageText, settings);
    
    // Set mock debug details
    latestDebugInfo.response = response;
    latestDebugInfo.tokens = Math.round((messageText.length + response.length) / 4);
    latestDebugInfo.rawPayload = { localMockActive: true, matchingFAQsLength: getFAQs().length };
    
    return response;
  }
}

/**
 * Calls the real Gemini 1.5 Flash API client-side
 */
async function generateGeminiResponse(messageText, history, settings) {
  const apiKey = settings.apiKey;
  const systemPrompt = settings.systemPrompt;
  
  const contents = [];
  const recentHistory = history.slice(-6);
  recentHistory.forEach(msg => {
    contents.push({
      role: msg.sender === 'customer' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    });
  });
  
  if (contents.length === 0 || contents[contents.length - 1].parts[0].text !== messageText) {
    contents.push({
      role: 'user',
      parts: [{ text: messageText }]
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  
  const payload = {
    contents: contents,
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    },
    generationConfig: {
      maxOutputTokens: 250,
      temperature: 0.7
    }
  };
  
  latestDebugInfo.rawPayload = payload;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error: ${response.status} - ${errorText}`);
  }
  
  const data = await response.json();
  const botText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!botText) {
    throw new Error('Empty response from Gemini API');
  }
  
  return botText;
}

/**
 * Generates responses using local keyword matching and FAQ tables.
 */
function generateMockResponse(messageText, settings) {
  const lower = messageText.toLowerCase();
  const faqs = getFAQs();
  
  if (lower.includes('human') || lower.includes('transfer') || lower.includes('live agent') || lower.includes('support agent')) {
    latestDebugInfo.confidence = 100; // Handover intent matched
    return `Understood. I am transferring this chat session to a live support agent right now. Please hold on, someone from the ${settings.companyName} team will join this conversation in a moment!`;
  }
  
  // Check for FAQ matches
  let bestMatch = null;
  let highestScore = 0;
  
  faqs.forEach(faq => {
    let score = 0;
    const qWords = faq.question.toLowerCase().split(/\s+/);
    const mWords = lower.split(/\s+/);
    
    qWords.forEach(qw => {
      if (qw.length > 3 && mWords.includes(qw)) {
        score += 2;
      } else if (qw.length > 3 && lower.includes(qw)) {
        score += 1;
      }
    });
    
    if (score > highestScore) {
      highestScore = score;
      bestMatch = faq;
    }
  });
  
  // Set debug score confidence
  latestDebugInfo.confidence = highestScore > 0 ? Math.min(Math.round((highestScore / 6) * 100), 95) : 10;
  
  if (bestMatch && highestScore >= 2) {
    return bestMatch.answer;
  }
  
  if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
    return `Hello! Welcome to ${settings.companyName} Support. I'm ${settings.botName}, your AI assistant. How can I help you today? You can ask about order status, refunds, or technical questions.`;
  }
  
  if (lower.includes('price') || lower.includes('cost') || lower.includes('pricing') || lower.includes('subscription')) {
    return `Our standard plans start at $19/month for the Basic pack and $49/month for the Pro plan. All plans come with a 14-day free trial. If you have custom enterprise needs, let me know and I can arrange a quote with our sales team.`;
  }
  
  if (lower.includes('status') || lower.includes('order number') || lower.includes('where is my')) {
    return `To check your order status, please provide your Order ID (usually formats like #AC-89021). Alternatively, you can log into your account dashboard under the "Orders" page to view real-time tracking details.`;
  }
  
  const fallbacks = [
    `I want to make sure I get this right for you. Could you share details like your order ID or account email?`,
    `I see. I've noted down that topic. If you need a more specific response or want a human to step in, just say "transfer to human".`,
    `I can help with billing, technical, or shipping issues. Could you clarify your question or specify what you are trying to do?`,
    `Let me check that. If you'd prefer to speak directly with an agent, I can transfer you immediately.`
  ];
  
  const randomIndex = Math.floor(Math.random() * fallbacks.length);
  return fallbacks[randomIndex];
}

/**
 * Automates creating FAQ articles using Gemini
 */
export async function generateAIFAQs(companyName, botName, apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  
  const prompt = `Generate exactly 5 frequently asked questions and detailed answers for a customer support knowledge base of a premium futuristic shop named "${companyName}". The AI assistant name is "${botName}". The output MUST be a valid JSON array of objects, where each object has precisely these fields: "question" (string), "answer" (string), and "category" (string which must be either "Billing", "Support", "Technical", or "Feedback"). Do not output any markdown code blocks, do not wrap in \`\`\`json, output only raw, clean JSON data.`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        role: 'user',
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        maxOutputTokens: 1000,
        temperature: 0.7
      }
    })
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error: ${response.status} - ${errorText}`);
  }
  
  const data = await response.json();
  let botText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!botText) {
    throw new Error('Empty response from Gemini API');
  }

  // Sanitization: Strip markdown triple-backtick markers if Gemini ignored system prompt instruction
  botText = botText.replace(/```json/g, '').replace(/```/g, '').trim();

  try {
    const parsed = JSON.parse(botText);
    if (Array.isArray(parsed)) {
      return parsed.map((item, index) => ({
        id: `faq_gen_${Date.now()}_${index}`,
        question: item.question || 'Generated Question',
        answer: item.answer || 'Generated Answer',
        category: item.category || 'Support'
      }));
    }
    throw new Error('Parsed object is not an array.');
  } catch (err) {
    console.error('JSON parsing failed on Gemini FAQ response:', botText);
    throw new Error('Gemini did not return valid JSON format. Raw output: ' + botText.substring(0, 100));
  }
}
