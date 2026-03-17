import fetch from 'node-fetch';
import { env } from '../config/env.js';

export async function perguntarIA(pergunta) {
  if (!pergunta) return 'Pergunta vazia.';

  if (!env.geminiApiKey) {
    console.error('GEMINI_API_KEY nao encontrada no .env');
    return 'Nao consegui responder.';
  }

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.geminiApiKey
        },
        body: JSON.stringify({
          model: 'gemini-2.0-flash',
          contents: [{ parts: [{ text: pergunta }] }]
        })
      }
    );

    if (!response.ok) {
      console.error('Erro na API Gemini:', response.status, response.statusText);
      return 'Nao consegui responder.';
    }

    const data = await response.json();
    const resposta = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!resposta || !resposta.trim()) {
      return 'Nao consegui responder.';
    }

    return resposta;
  } catch (err) {
    console.error('Erro ao chamar a IA:', err);
    return 'Nao consegui responder.';
  }
}
