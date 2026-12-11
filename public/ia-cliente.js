// ia-cliente.js — cole no app (front-end) e use perguntarIA() no lugar da chamada antiga ao Gemini.

// Reduz o print antes de enviar (deixa mais rápido e evita erro de tamanho).
function comprimirImagem(arquivo, maxLado = 1280, qualidade = 0.8) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = reject;
    leitor.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const escala = Math.min(1, maxLado / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", qualidade));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}

// mensagem: texto do usuário
// arquivoImagem: File do <input type="file"> (ou null)
// historico: [{ role: "user" | "assistant", content: "..." }] das últimas mensagens (opcional)
async function perguntarIA(mensagem, arquivoImagem = null, historico = []) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const imagem = arquivoImagem ? await comprimirImagem(arquivoImagem) : null;
    const r = await fetch("/.netlify/functions/ia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensagem, imagem, historico }),
      signal: ctrl.signal,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.resposta) throw new Error(data.erro || `HTTP ${r.status}`);
    return data.resposta;
  } catch (e) {
    console.error("Erro na IA:", e);
    return "⚠️ A IA está ocupada agora. Tente de novo em alguns segundos ou abra um chamado com o técnico.";
  } finally {
    clearTimeout(timer);
  }
}

// Exemplo de uso:
// const resposta = await perguntarIA(campoTexto.value, inputPrint.files[0] || null, historico);
// historico.push({ role: "user", content: campoTexto.value }, { role: "assistant", content: resposta });
