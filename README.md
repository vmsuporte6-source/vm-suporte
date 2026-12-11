# VM Suporte: projeto completo

Objetivo: banco de dados criado, site publicado no Netlify e um teste confirmando que tudo está conectado.


## 1. Banco de dados (Supabase)
1. Crie uma conta em supabase.com e clique em **New project** (nome: `vm-suporte`, região: South America (São Paulo), guarde a senha do banco).
2. Abra **SQL Editor > New query**, cole `supabase/schema.sql` e clique em **Run**. Depois faça o mesmo com `supabase/schema_passo2.sql` (códigos). Deve aparecer "Success" nos dois.
3. Em **Project Settings > API**, copie:
   - a **Project URL**;
   - a **chave secreta** (`service_role` ou "secret"). NÃO é a chave pública `anon`.

## 2. Código no GitHub
1. Crie uma conta em github.com e um repositório **privado** chamado `vm-suporte`.
2. Em **Add file > Upload files**, envie o conteúdo desta pasta (mantendo as pastas `public`, `netlify` e `supabase` e os arquivos `package.json`, `netlify.toml`).

## 3. Site (Netlify)
1. Em netlify.com, **Add new site > Import an existing project**, escolha o GitHub e o repositório `vm-suporte`. Não precisa mudar nada nas configurações e clique em Deploy.
2. Em **Site configuration > Environment variables**, crie:
   - `SUPABASE_URL` = a Project URL
   - `SUPABASE_SERVICE_KEY` = a chave secreta
   - `ADMIN_PASSWORD` = uma senha LONGA só sua (acesso ao `/admin`)
   - `GROQ_API_KEY` = chave criada em console.groq.com (a IA usa a Groq). Opcional: `IA_DAILY_LIMIT` (padrão 20 perguntas por cliente por dia) `GROQ_MODEL` e `GROQ_MODEL_RESERVA`
3. Em **Deploys > Trigger deploy > Deploy site** para aplicar as variáveis.

## 4. Teste
Abra `https://SEU-SITE.netlify.app/api/health`. Deve aparecer `"ok": true`.
Se aparecer `false`, me mande esse texto (ele não mostra nenhuma chave).

## Cuidados
- Nunca envie as chaves no chat nem coloque dentro de arquivos do site. Só nas variáveis do Netlify.
- Cada publicação em produção gasta créditos do plano gratuito do Netlify. Evite publicar à toa.

## Como usar
- Cliente: `https://SEU-SITE.netlify.app`. Administrador: `https://SEU-SITE.netlify.app/admin`.
- Cliente se cadastra e paga o Pix. Em `/admin > Clientes` aparece como *pendente*. Confira o Pix no banco, clique em **Liberar** e envie o código pelo botão do WhatsApp.
- **Gerar código** (aba Códigos) cria um código avulso, válido para uma pessoa só.
- Para trocar de aparelho, o cliente usa **Já sou cliente** com WhatsApp + código.
- Revise `public/privacidade.html` e `public/termos.html` (são rascunhos).

## 5. Instalar no celular
- **Android (PWA):** abra o site no Chrome e toque em **Instalar app** (ou menu > Adicionar à tela inicial).
- **iPhone:** no Safari, Compartilhar > **Adicionar à Tela de Início**.
- **APK:** em pwabuilder.com informe a URL do site e escolha **Package for stores > Android** para baixar o APK/AAB.
