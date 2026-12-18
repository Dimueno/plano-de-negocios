# Colocar o envio de e-mail no ar (gratuito)

O site é estático e não pode guardar segredos. Por isso o envio passa por um pequeno programa (Cloudflare Worker, grátis) que guarda a chave do Brevo (e-mail, grátis: 300 e-mails/dia).

Testar sem contas: `node tools/servir.mjs` → http://localhost:8080 (e-mails de mentira em http://localhost:8080/caixa).

## 1. Brevo (e-mail)
1. Crie uma conta em brevo.com (plano gratuito).
2. Em *Senders & IP → Senders*, cadastre e verifique o e-mail remetente (um Gmail serve para começar; para entregar melhor, use um domínio próprio com SPF/DKIM).
3. Em *SMTP & API → API Keys*, gere uma chave **v3**. Guarde-a: ela é um segredo.

## 2. Cloudflare Worker
1. Crie conta em cloudflare.com → *Workers & Pages → Create → Worker*. Cole o conteúdo de `servidor/enviar-email.mjs`.
2. Em *Settings → Variables and Secrets*:
   - `BREVO_API_KEY` (tipo **Secret**): a chave do passo 1.
   - `REMETENTE_EMAIL`: o remetente verificado; `REMETENTE_NOME`: ex. Plano de Negócio.
   - `DONO_EMAIL`: onde você recebe a cópia.
   - `ORIGENS_PERMITIDAS`: endereço do site (ex. `https://SEU-USUARIO.github.io`), sem barra no final.
3. Limite de abuso: crie um *KV namespace* e ligue-o ao Worker com o nome `LIMITE`.
4. Copie o endereço do Worker (`https://....workers.dev`).

## 3. Ligar o site
Em `js/config.js`, preencha `envio.url` com o endereço do Worker, rode `node --test tests/` e publique.
