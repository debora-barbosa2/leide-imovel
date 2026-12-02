import { agentInstructions } from "../../../src/agent/instructions.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type ChatTurn = {
  role: "user" | "model";
  parts: { text: string }[];
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Método não permitido." }, 405);
  }

  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== "object") {
      return jsonResponse({ error: "Requisição inválida." }, 400);
    }

    const payload = body as { message?: unknown; history?: unknown };
    if (typeof payload.message !== "string" || !payload.message.trim()) {
      return jsonResponse({ error: "Mensagem inválida." }, 400);
    }

    const history: ChatTurn[] = Array.isArray(payload.history)
      ? payload.history.flatMap((turn: unknown): ChatTurn[] => {
          if (!turn || typeof turn !== "object") return [];
          const item = turn as { role?: unknown; parts?: unknown };
          if (
            (item.role !== "user" && item.role !== "model") ||
            !Array.isArray(item.parts)
          ) {
            return [];
          }

          const textPart = item.parts.find(
            (part: unknown): part is { text: string } =>
              !!part &&
              typeof part === "object" &&
              "text" in part &&
              typeof part.text === "string",
          );
          if (!textPart?.text.trim()) return [];

          return [{ role: item.role, parts: [{ text: textPart.text.slice(0, 8000) }] }];
        })
      : [];

    const contents = history.slice(-40);
    while (contents[0]?.role === "model") contents.shift();
    contents.push({
      role: "user",
      parts: [{ text: payload.message.trim().slice(0, 8000) }],
    });

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return jsonResponse({ error: "Serviço de atendimento indisponível." }, 503);
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: agentInstructions }],
          },
          contents,
        }),
      },
    );

    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini API returned an unsuccessful response.", response.status);
      return jsonResponse({ error: "Não foi possível responder agora." }, 502);
    }

    const answer =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Não consegui gerar uma resposta.";
    return jsonResponse({ answer });
  } catch (error: unknown) {
    console.error(
      "Erro na função leide-assistant:",
      error instanceof Error ? error.message : "Erro desconhecido.",
    );
    return jsonResponse({ error: "Não foi possível responder agora." }, 500);
  }
});
