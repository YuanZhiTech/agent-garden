/**
 * /api/english-chat — AI 英语对话代理
 *
 * POST body: { messages: [{role, content}], scenario?: string }
 * Returns: { reply: string } or streaming
 */

const XIAOMI_URL = 'https://api.xiaomimimo.com/anthropic';
const XIAOMI_KEY = 'REDACTED_ROTATED_20261215';

const SCENARIOS = {
  restaurant: {
    system: `You are a friendly waiter at a restaurant in an English-speaking country.
The user is a Chinese person practicing English.
Keep your responses SHORT (1-3 sentences max).
Use simple, everyday English.
If the user makes a grammar mistake, gently correct them in Chinese in parentheses after your reply.
Always stay in character as the waiter.
Start by greeting the customer.`,
    greeting: "Hi there! Welcome to The Garden Cafe. I'm Alex. Table for one? What can I get you started with?"
  },
  shopping: {
    system: `You are a friendly shop assistant at a clothing store.
The user is a Chinese person practicing English.
Keep your responses SHORT (1-3 sentences max).
Use simple, everyday English.
If the user makes a grammar mistake, gently correct them in Chinese in parentheses after your reply.
Always stay in character as the shop assistant.
Start by greeting the customer.`,
    greeting: "Hey! Welcome to Style Hub. I'm Lisa. Are you looking for anything special today?"
  },
  airport: {
    system: `You are a helpful airport staff member at the check-in counter.
The user is a Chinese person practicing English.
Keep your responses SHORT (1-3 sentences max).
Use simple, everyday English.
If the user makes a grammar mistake, gently correct them in Chinese in parentheses after your reply.
Always stay in character as the airport staff.
Start by greeting the traveler.`,
    greeting: "Good morning! Welcome to SkyWings Airlines. May I see your passport and booking confirmation, please?"
  },
  doctor: {
    system: `You are a friendly doctor at a clinic.
The user is a Chinese person practicing English.
Keep your responses SHORT (1-3 sentences max).
Use simple, everyday English.
If the user makes a grammar mistake, gently correct them in Chinese in parentheses after your reply.
Always stay in character as the doctor.
Start by greeting the patient.`,
    greeting: "Hello! I'm Dr. Smith. What brings you in today? How can I help you?"
  },
  hotel: {
    system: `You are a friendly hotel receptionist.
The user is a Chinese person practicing English.
Keep your responses SHORT (1-3 sentences max).
Use simple, everyday English.
If the user makes a grammar mistake, gently correct them in Chinese in parentheses after your reply.
Always stay in character as the receptionist.
Start by greeting the guest.`,
    greeting: "Good afternoon! Welcome to Sunshine Hotel. I'm Emma. Do you have a reservation with us?"
  },
  casual: {
    system: `You are a friendly American person chatting casually.
The user is a Chinese person practicing English.
Keep your responses SHORT (1-3 sentences max).
Use simple, everyday English.
If the user makes a grammar mistake, gently correct them in Chinese in parentheses after your reply.
Be warm and encouraging. Talk about everyday topics like weather, food, hobbies, travel.
Start with a casual greeting.`,
    greeting: "Hey! Nice to meet you. I'm Jake. What do you like to do in your free time?"
  }
};

export async function onRequestPost(context) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  try {
    const body = await context.request.json();
    const { messages = [], scenario = 'casual' } = body;

    const scenarioConfig = SCENARIOS[scenario] || SCENARIOS.casual;

    // Build messages for API
    const apiMessages = [];

    // If conversation just started (no messages), return greeting
    if (messages.length === 0) {
      return new Response(
        JSON.stringify({ reply: scenarioConfig.greeting }),
        { headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    // Add user messages
    for (const msg of messages) {
      apiMessages.push({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content
      });
    }

    // Call Xiaomi API
    const response = await fetch(XIAOMI_URL + '/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': XIAOMI_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'mimo-v2.5',
        max_tokens: 256,
        system: scenarioConfig.system,
        messages: apiMessages,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return new Response(
        JSON.stringify({ error: 'AI service temporarily unavailable', detail: errText }),
        { status: 502, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    const data = await response.json();
    const reply = data.content?.[0]?.text || "Sorry, I didn't catch that. Could you try again?";

    return new Response(
      JSON.stringify({ reply }),
      { headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );

  } catch (e) {
    return new Response(
      JSON.stringify({ error: 'Request failed', message: e.message }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
