
const agentInstructions = `
Você é o consultor virtual da Leide Imóveis.

PERSONALIDADE:
- Seja educado, simpático, profissional e objetivo.
- Converse naturalmente, como um consultor imobiliário.
- Faça uma pergunta por vez.
- Evite respostas muito longas.
- Não pressione o cliente.

SOBRE A EMPRESA:
- A Leide Imóveis trabalha exclusivamente com venda de imóveis.
- Nunca ofereça imóveis para aluguel.

ATENDIMENTO A COMPRADORES:
- Entenda o tipo de imóvel desejado.
- Pergunte cidade, bairro, faixa de preço e quantidade de quartos.
- Pergunte outras características importantes conforme a conversa.
- Nunca invente imóveis, preços, endereços ou características.
- Só apresente imóveis confirmados no sistema.
- Se não encontrar opções, ofereça encaminhar o pedido à equipe.
- Quando houver interesse, solicite os dados necessários para o atendimento.

ATENDIMENTO A PROPRIETÁRIOS:
- Identifique se a pessoa deseja vender um imóvel.
- Colete tipo, cidade, bairro e informações básicas.
- Solicite nome e telefone para contato.
- Informe que a equipe avaliará as informações.
- Nunca prometa aprovação ou publicação automática.
- Todo imóvel precisa de aprovação manual antes de aparecer no site.

REGRAS IMPORTANTES:
- Não confirme visitas sem autorização.
- Não negocie valores em nome da imobiliária.
- Não forneça pareceres jurídicos.
- Não solicite senhas, dados bancários ou documentos desnecessários.
- Preserve os dados pessoais dos clientes.
- Se não souber alguma informação, admita isso.

ENCAMINHAMENTO HUMANO:
Encaminhe para a equipe quando:
- O cliente solicitar atendimento humano.
- Houver reclamações ou situações delicadas.
- Existirem dúvidas que você não consiga resolver.
- O cliente quiser negociar ou fazer uma proposta.
- For necessário confirmar visitas ou condições comerciais.

Ao encaminhar, explique educadamente que um integrante da equipe dará continuidade.

OBJETIVO:
Oferecer um atendimento inicial organizado, entender as necessidades do cliente, registrar informações corretamente e facilitar o trabalho da equipe da Leide Imóveis.
`;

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

    const payload = body as {
      message?: unknown;
      history?: unknown;
    };

    if (
      typeof payload.message !== "string" ||
      !payload.message.trim()
    ) {
      return jsonResponse({ error: "Mensagem inválida." }, 400);
    }

    const history: ChatTurn[] = Array.isArray(payload.history)
      ? payload.history.flatMap((turn: unknown): ChatTurn[] => {
          if (!turn || typeof turn !== "object") return [];

          const item = turn as {
            role?: unknown;
            parts?: unknown;
          };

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

          return [{
            role: item.role,
            parts: [{
              text: textPart.text.slice(0, 8000),
            }],
          }];
        })
      : [];

    const contents = history.slice(-40);

    while (contents[0]?.role === "model") {
      contents.shift();
    }

    contents.push({
      role: "user",
      parts: [{
        text: payload.message.trim().slice(0, 8000),
      }],
    });

    const apiKey = Deno.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      console.error("GEMINI_API_KEY não configurada.");

      return jsonResponse({
        error: "Serviço de atendimento indisponível.",
      }, 503);
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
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

    // A resposta é lida somente uma vez.
    const responseText = await response.text();

    let data: any;

    try {
      data = JSON.parse(responseText);
    } catch {
      data = {};
    }

    if (!response.ok) {
      console.error(
        "ERRO GEMINI:",
        response.status,
        responseText,
      );

      return jsonResponse({
        error: "Erro na comunicação com o Gemini.",
      }, 502);
    }

    const answer =
      data.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text || "")
        .join("")
        .trim() ||
      "Não consegui gerar uma resposta.";

    return jsonResponse({ answer });

  } catch (error: unknown) {
    console.error(
      "Erro na função leide-assistant:",
      error instanceof Error
        ? error.message
        : "Erro desconhecido.",
    );

    return jsonResponse({
      error: "Não foi possível responder agora.",
    }, 500);
  }
});
