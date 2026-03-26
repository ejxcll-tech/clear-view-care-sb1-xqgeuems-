import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { text, language = "en" } = await req.json();

    if (!text || text.trim().length < 10) {
      return new Response(
        JSON.stringify({ error: "Text is too short or missing" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const openAIKey = Deno.env.get("OPENAI_API_KEY");

    const languageNames: Record<string, string> = {
      en: "English",
      es: "Spanish",
      fr: "French",
      de: "German",
      pt: "Portuguese",
      zh: "Chinese",
      ja: "Japanese",
      ar: "Arabic",
    };

    const languageName = languageNames[language] || "English";

    if (!openAIKey) {
      console.error("OpenAI API key not configured");
      return Response.json(getFallbackSimplification(text), {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      });
    }

    const systemPrompt = `You simplify documents in ${languageName} for adults with mild to moderate developmental delays. Use short sentences, concrete language, and define any legal or financial terms. Use culturally appropriate simple language relevant to ${languageName} context. Avoid metaphors, complex conditionals, and abstract phrasing. Highlight obligations, deadlines, and money clearly.

Return a JSON object with:
1. summary: A short plain-language summary (2-3 sentences) in ${languageName}
2. keyPoints: Array of 5-8 key points (simple, concrete statements) in ${languageName}
3. importantActions: Array of objects with "action" and "deadline" fields in ${languageName}
4. glossary: Array of glossary terms with simple definitions and example sentences. Include any complex, legal, financial, or technical terms that appear in the document.

Example format:
{
  "summary": "This is about paying your rent. You need to pay $500 by the 5th of each month. If you pay late, you will be charged an extra $25.",
  "keyPoints": [
    "Your rent is $500 per month",
    "Rent is due on the 5th day of each month",
    "Late payments cost an extra $25",
    "You can pay by check or online"
  ],
  "importantActions": [
    {
      "action": "Pay your rent",
      "deadline": "5th of each month"
    }
  ],
  "glossary": [
    {
      "term": "rent",
      "definition": "Money you pay each month to live in a home or apartment",
      "example": "Your rent is $500 per month, which means you pay $500 every month to stay in your apartment"
    },
    {
      "term": "late payment",
      "definition": "When you pay money after the day it was due",
      "example": "If your rent is due on the 5th and you pay on the 10th, that is a late payment"
    }
  ]
}

IMPORTANT: All text in the response must be in ${languageName}.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openAIKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: `Please simplify the following document:\n\n${text}`,
          },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      console.error("OpenAI API error:", await response.text());
      return Response.json(getFallbackSimplification(text), {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      });
    }

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Error:", error);

    return new Response(
      JSON.stringify({
        error: "Failed to process text",
        details: error.message,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});

function getFallbackSimplification(text: string) {
  const preview = text.length > 200 ? text.substring(0, 200) + "..." : text;

  return {
    summary: `This document talks about: ${preview}`,
    keyPoints: [
      "This is a demonstration version",
      "To use the full simplification feature, add your OpenAI API key",
      "The real version will make complex text much easier to understand",
      "It will break down important information into simple points",
      "You'll see clear actions you need to take",
    ],
    importantActions: [
      {
        action: "Set up your OpenAI API key to enable full simplification",
        deadline: "Before using this feature",
      },
    ],
  };
}
