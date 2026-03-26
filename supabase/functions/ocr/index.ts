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
    const formData = await req.formData();
    const imageFile = formData.get("image") as File;
    const language = formData.get("language") as string || "en";

    if (!imageFile) {
      return new Response(
        JSON.stringify({ error: "No image provided" }),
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

    if (!openAIKey) {
      console.error("OpenAI API key not configured");
      return new Response(
        JSON.stringify({
          text: "This is sample extracted text. To enable real OCR, please add your OpenAI API key. The actual feature will extract text from your images automatically.",
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const imageBytes = await imageFile.arrayBuffer();
    const base64Image = btoa(
      String.fromCharCode(...new Uint8Array(imageBytes))
    );

    const languageName = languageNames[language] || "English";
    const extractionPrompt = `Extract all text from this image in ${languageName}, including handwriting if present.

Preserve the document's layout structure by:
1. Identifying and preserving tables, columns, and sections
2. Maintaining the reading order (top to bottom, left to right)
3. Indicating layout breaks with clear markers
4. Detecting and extracting handwritten text as well as printed text

Return the extracted text with layout information in JSON format:
{
  "text": "full extracted text with layout preserved",
  "layout": {
    "hasHandwriting": boolean,
    "hasTables": boolean,
    "hasColumns": boolean,
    "sections": [
      {
        "type": "paragraph|table|handwritten|heading",
        "content": "section content"
      }
    ]
  }
}

If there is no readable text, return an empty text field.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openAIKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: extractionPrompt,
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${imageFile.type};base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        max_tokens: 4000,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("OpenAI API error:", error);
      throw new Error("Failed to process image");
    }

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);

    return new Response(
      JSON.stringify({
        text: result.text,
        layout: result.layout,
        detectedLanguage: language,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error:", error);

    return new Response(
      JSON.stringify({
        error: "Failed to extract text",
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
