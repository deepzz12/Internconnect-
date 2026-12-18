const { GoogleGenAI } = require('@google/genai');

let client;

const getClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    const error = new Error('Gemini is not configured. Set GEMINI_API_KEY on the server.');
    error.status = 503;
    error.expose = true;
    throw error;
  }

  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
};

const generateWithRetry = async (client, request) => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await client.models.generateContent(request);
    } catch (error) {
      if (error.status !== 503 || attempt >= 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
    }
  }
};

const generateJson = async ({ systemInstruction, prompt }) => {
  let response;
  try {
    response = await generateWithRetry(getClient(), {
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });
  } catch (providerError) {
    if (providerError.status === 503 && providerError.expose) throw providerError;
    const messages = {
      401: 'Gemini rejected the API key. Check GEMINI_API_KEY in the server environment.',
      403: 'Gemini denied access. Check that the API key is active and allowed to use the Gemini API.',
      404: 'The configured Gemini model is unavailable to this API key. Set GEMINI_MODEL to a model enabled for your account.',
      429: 'Gemini rate limit reached. Retry in a few minutes.',
      503: 'Gemini is experiencing high demand. Please retry shortly.',
    };
    const status = messages[providerError.status] ? providerError.status : 502;
    const error = new Error(messages[status] || 'Gemini is temporarily unavailable. Please retry.');
    error.status = status;
    error.expose = true;
    throw error;
  }

  const text = response.text;
  if (!text) throw new Error('Gemini returned an empty response.');

  try {
    return JSON.parse(text);
  } catch {
    const error = new Error('Gemini returned invalid JSON. Please retry the request.');
    error.status = 502;
    error.expose = true;
    throw error;
  }
};

module.exports = { generateJson };