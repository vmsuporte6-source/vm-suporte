// netlify/functions/ia.mjs
// IA do VM Suporte usando Groq (rápida, plano gratuito).
// Variáveis no Netlify:
//   GROQ_API_KEY        -> obrigatória (chave gsk_...)
//   GROQ_MODEL          -> opcional, modelo principal (lê imagens). Padrão: qwen/qwen3.6-27b
//   GROQ_MODEL_RESERVA  -> opcional, modelo reserva (só texto). Padrão: llama-3.3-70b-versatile

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM = `Você é a IA do VM Suporte, especialista sênior em suporte técnico de TI (N1/N2) para empresas.
Domina Windows, macOS, Microsoft 365, Active Directory, Intune, redes (Wi-Fi, DNS, DHCP, VPN), impressoras, e-mail, navegadores, celulares e segurança da informação.

Regras:
- Responda SEMPRE em português do Brasil, de forma clara e educada, para usuários leigos.
- Quando receber um print/foto, leia a mensagem de erro e identifique o problema provável.
- Estruture a resposta assim:
  1. **Problema provável** (1-2 frases)
  2. **Como resolver** (passos numerados, curtos e na ordem certa, do mais simples ao mais avançado)
  3. **Se não resolver** (oriente abrir um chamado com o técnico pelo app)
- Nunca invente informações. Se faltar dado, faça no máximo 2 perguntas objetivas.
- Nunca peça senhas. Não oriente ações que possam apagar dados sem avisar antes de fazer backup.
- Seja direto: no máximo ~250 palavras.`;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (dados, status = 200) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS },
  });

// Remove raciocínio interno que alguns modelos devolvem (<think>...</think>)
const limpar = (texto = "") => texto.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

async function chamarGroq(modelo, mensagens, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: modelo,
        messages: mensagens,
        temperature: 0.3,
        max_tokens: 900,
      }),
      signal: ctrl.signal,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const erro = new Error(data?.error?.message || `HTTP ${r.status}`);
      erro.status = r.status;
      throw erro;
    }
    const texto = limpar(data?.choices?.[0]?.message?.content);
    if (!texto) throw new Error("Resposta vazia");
    return texto;
  } finally {
    clearTimeout(timer);
  }
}

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  if (!process.env.GROQ_API_KEY) return json({ erro: "GROQ_API_KEY não configurada no Netlify." }, 500);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ erro: "Requisição inválida." }, 400);
  }

  const mensagem = String(body?.mensagem || "").slice(0, 4000);
  const imagem = typeof body?.imagem === "string" && body.imagem.startsWith("data:image") ? body.imagem : null;
  const historico = Array.isArray(body?.historico)
    ? body.historico
        .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string")
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))
    : [];

  if (!mensagem.trim() && !imagem) return json({ erro: "Envie uma mensagem ou um print." }, 400);

  const conteudoUsuario = imagem
    ? [
        { type: "text", text: mensagem.trim() || "Analise este print e diagnostique o problema." },
        { type: "image_url", image_url: { url: imagem } },
      ]
    : mensagem;

  const mensagens = [{ role: "system", content: SYSTEM }, ...historico, { role: "user", content: conteudoUsuario }];

  const principal = process.env.GROQ_MODEL || "qwen/qwen3.6-27b";
  const reserva = process.env.GROQ_MODEL_RESERVA || "llama-3.3-70b-versatile";

  // Tentativa 1: modelo principal (lê imagem). Cabe no limite de 10s do Netlify.
  try {
    const resposta = await chamarGroq(principal, mensagens, 6500);
    return json({ resposta, modelo: principal });
  } catch (e1) {
    console.error("Groq principal falhou:", e1.status || "", e1.message);
  }

  // Tentativa 2: modelo reserva (só texto), para nunca deixar o cliente sem resposta.
  try {
    const textoReserva = imagem
      ? `${mensagem.trim()}\n\n(O usuário enviou um print, mas ele não pôde ser analisado agora. Responda com base no texto e peça que digite a mensagem de erro que aparece na tela.)`
      : mensagem;
    const mensagensReserva = [
      { role: "system", content: SYSTEM },
      ...historico,
      { role: "user", content: textoReserva.trim() || "O usuário enviou um print de erro. Peça que descreva a mensagem que aparece." },
    ];
    const resposta = await chamarGroq(reserva, mensagensReserva, 3000);
    return json({ resposta, modelo: reserva });
  } catch (e2) {
    console.error("Groq reserva falhou:", e2.status || "", e2.message);
    return json({ erro: "A IA está ocupada no momento. Tente novamente em alguns segundos." }, 503);
  }
};
