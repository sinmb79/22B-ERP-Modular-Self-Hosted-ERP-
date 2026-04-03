import type { AIProviderId, AIPreferences } from "../config/settings";

export interface TextGenerationRequest {
  provider: AIProviderId;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
}

function getTextFromUnknownResponse(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const maybePayload = payload as Record<string, unknown>;
  const outputText = maybePayload.output_text;

  if (typeof outputText === "string" && outputText.trim().length > 0) {
    return outputText.trim();
  }

  const choices = maybePayload.choices;

  if (Array.isArray(choices)) {
    const content = (choices[0] as Record<string, unknown> | undefined)?.message as
      | Record<string, unknown>
      | undefined;
    const text = content?.content;

    if (typeof text === "string" && text.trim().length > 0) {
      return text.trim();
    }
  }

  const output = maybePayload.output;

  if (Array.isArray(output)) {
    for (const item of output) {
      const message = item as Record<string, unknown>;
      const content = message.content;

      if (Array.isArray(content)) {
        for (const part of content) {
          const text = (part as Record<string, unknown>).text;

          if (typeof text === "string" && text.trim().length > 0) {
            return text.trim();
          }
        }
      }
    }
  }

  return null;
}

export async function generateTextWithProvider(
  request: TextGenerationRequest
): Promise<string> {
  if (request.provider === "openai") {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${request.apiKey}`
      },
      body: JSON.stringify({
        model: request.model,
        temperature: 0,
        messages: [
          { role: "system", content: request.systemPrompt },
          { role: "user", content: request.userPrompt }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI request failed with ${response.status}`);
    }

    const payload = (await response.json()) as unknown;
    const text = getTextFromUnknownResponse(payload);

    if (!text) {
      throw new Error("OpenAI response did not include text output.");
    }

    return text;
  }

  if (request.provider === "claude") {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": request.apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: request.model,
        max_tokens: 800,
        system: request.systemPrompt,
        messages: [
          {
            role: "user",
            content: request.userPrompt
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Anthropic request failed with ${response.status}`);
    }

    const payload = (await response.json()) as { content?: Array<{ text?: string }> };
    const text = payload.content?.find((item) => typeof item.text === "string")?.text?.trim();

    if (!text) {
      throw new Error("Anthropic response did not include text output.");
    }

    return text;
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${request.model}:generateContent?key=${request.apiKey}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: request.systemPrompt }]
        },
        contents: [
          {
            parts: [{ text: request.userPrompt }]
          }
        ],
        generationConfig: {
          temperature: 0
        }
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Google Gemini request failed with ${response.status}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };
  const text = payload.candidates?.[0]?.content?.parts?.find((part) => typeof part.text === "string")
    ?.text?.trim();

  if (!text) {
    throw new Error("Google Gemini response did not include text output.");
  }

  return text;
}

export function resolveModelForProvider(
  preferences: AIPreferences,
  provider: AIProviderId
): string {
  return preferences.models[provider];
}
