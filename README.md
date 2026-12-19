# Plano de Negócio — passo a passo / Business Plan — step by step

🌐 **Site / Live site:** https://dimueno.github.io/plano-de-negocios/

[🇧🇷 Português](#-português) · [🇬🇧 English](#-english)

---

## 🇧🇷 Português

Ferramenta web (HTML + JavaScript puro, sem build) para quem quer elaborar um plano de negócios: o usuário preenche
as seções, os cálculos financeiros são feitos sozinhos e, no fim, sai um relatório completo para imprimir/salvar em PDF
ou baixar como arquivo (e, se configurado, receber por e-mail).

Segue a estrutura clássica de um plano de negócios, ensinada em cursos de Administração: Sumário Executivo, Análise de Mercado,
Marketing, Operacional, Financeiro (5.1 a 5.13), Cenários, F.O.F.A., Avaliação e Roteiro de coleta.

### Recursos
- Formulários guiados com ajuda em cada quadro e cálculos ao vivo (investimento, capital de giro, caixa mínimo,
  depreciação, demonstrativo de resultados, ponto de equilíbrio, lucratividade, rentabilidade, retorno).
- **Critérios e verificações**: forma jurídica x número de sócios, limites do MEI e do Simples, impostos que não se
  aplicam ao enquadramento, fontes de recursos x investimento, cenário pessimista etc.
- **Modo escuro** (lembra a escolha e respeita a preferência do aparelho), botão de **voltar ao início**, cabeçalho,
  menu lateral e rodapé fixos, e layout para celular (tabelas viram cartões), tablet e computador.
- **Proteção contra perda de dados**: salva a cada alteração e ao fechar/trocar de aba, mantém uma cópia de segurança
  automática e se recupera sozinho de dado corrompido, pede armazenamento persistente ao navegador, avisa se o mesmo
  plano for aberto em outra aba, lembra de baixar um backup e retoma na última seção.
- Vários planos, duplicar, exportar/importar (`.json`) e plano de exemplo.
- Relatório final com a ordem e os quadros do plano; impressão em PDF e download em HTML.
- **Envio por e-mail (opcional)**: o plano pode ser enviado ao e-mail da pessoa, com cópia ao responsável pela
  ferramenta, usando serviços gratuitos (Brevo + Cloudflare Worker). Veja [`CONFIGURAR-EMAIL.md`](CONFIGURAR-EMAIL.md)
  e a [política de privacidade](privacidade.html).
- Os dados ficam no `localStorage` do navegador. CSP restritiva e escape de todo texto digitado.

### Telas
| Boas-vindas | Sumário Executivo | Plano Financeiro |
|---|---|---|
| ![Boas-vindas](docs/img/01-boas-vindas.png) | ![Sumário Executivo](docs/img/02-sumario-executivo.png) | ![Plano Financeiro](docs/img/03-plano-financeiro.png) |

| Revisão | Relatório final | Contato no rodapé |
|---|---|---|
| ![Revisão](docs/img/04-revisao.png) | ![Relatório final](docs/img/05-relatorio.png) | ![Contato](docs/img/06-rodape-contato.png) |

| Modo escuro | Celular | Tablet |
|---|---|---|
| ![Modo escuro](docs/img/07-modo-escuro.png) | <img src="docs/img/08-celular.png" width="220" alt="Celular"> | <img src="docs/img/09-tablet.png" width="260" alt="Tablet"> |

### Manual de uso
1. **Abra o site** e leia as boas-vindas. Clique em **Começar meu plano** ou em **Ver um plano de exemplo** para conhecer a ferramenta já preenchida.
2. **Preencha as seções** pelo menu lateral (no celular, pelo botão ☰), na ordem de 1 a 9. O número ao lado de cada seção mostra o quanto já foi preenchido. Cada quadro tem uma explicação do que escrever.
3. **Acompanhe os números**: na seção 5 (Plano Financeiro) os totais, o ponto de equilíbrio, a lucratividade e o retorno são calculados sozinhos. Avisos em amarelo, azul ou vermelho indicam inconsistências (por exemplo, limite do MEI ou recursos menores que o investimento).
4. **Seus dados ficam salvos** automaticamente neste navegador. Use **Planos ▾ → Exportar arquivo (backup)** de vez em quando; para continuar em outro aparelho, use **Importar arquivo**. Dá para ter vários planos e duplicá-los.
5. **Revise**: a tela *Revisão* lista o que falta ou está inconsistente, com atalho para cada ponto.
6. **Relatório final**: informe nome, telefone e e-mail, marque a concordância e clique em **Liberar meu relatório**. Depois você pode **Imprimir / Salvar como PDF**, **Baixar relatório (HTML)** ou, se o envio estiver ativado, **Enviar para o meu e-mail**.
7. **Extras**: 🌙 alterna o modo escuro; o botão ↑ volta ao início da página; **Contato** (rodapé) abre os contatos do desenvolvedor.

> Dica: o plano de exemplo (Cafeteria Grão & Prosa) mostra como cada quadro pode ser preenchido. Duplique-o e altere para o seu negócio.

### Rodar localmente
```
node tools/servir.mjs                  # http://localhost:8080  (e-mails de teste em /caixa)
node --test "tests/*.test.mjs"         # testes dos cálculos e do envio de e-mail
```
Também funciona abrindo `index.html` direto no navegador (sem o envio de e-mail).

### Publicar online (GitHub Pages)
1. Envie o repositório ao GitHub. 2. Em *Settings → Pages*, escolha **Source: GitHub Actions**.
O workflow `.github/workflows/pages.yml` roda os testes e publica a cada push em `main`.

### Atualizar parâmetros legais
Limites do MEI/Simples, formas jurídicas, vidas úteis e listas ficam em [`js/config.js`](js/config.js).
São valores de **referência**: confira a legislação vigente com um contador.

### Estrutura
| Arquivo | Papel |
|---|---|
| `js/calc.js` | Cálculos e critérios (funções puras, testadas) |
| `js/modelo.js` | Modelo de dados e normalização de planos importados |
| `js/ui.js` | Telas/formulários e atualização dos números |
| `js/relatorio.js` | Relatório final |
| `js/app.js` | Estado, armazenamento, navegação, importar/exportar, envio |
| `servidor/enviar-email.mjs` | Cloudflare Worker que envia o e-mail (chave da API fica só lá) |
| `tests/` | Testes com exemplos resolvidos de plano financeiro e do envio de e-mail |

### Observações
- A EIRELI foi extinta em 2021 e substituída pela SLU; a lista de formas jurídicas já reflete isso.
- Ferramenta educativa: não substitui a orientação de um contador ou consultor.
- Licença: MIT (veja o arquivo [LICENSE](LICENSE)).

---

## 🇬🇧 English

A web tool (plain HTML + JavaScript, no build step) for anyone who wants to write a business plan: the user fills in
the sections, the financial calculations are done automatically, and at the end a complete report is produced that can
be printed / saved as PDF or downloaded as a file (and, if configured, received by e-mail).

It follows the classic business-plan structure taught in business administration courses: Executive Summary, Market Analysis, Marketing, Operations, Financials (5.1 to 5.13), Scenarios, SWOT,
Evaluation and an information-gathering guide. The interface and the report are in **Brazilian Portuguese**, and the
legal parameters (MEI, Simples Nacional, company types) are specific to **Brazil**.

### Features
- Guided forms with help on every table and live calculations (investment, working capital, minimum cash,
  depreciation, income statement, break-even point, profit margin, return on investment, payback).
- **Criteria and checks**: legal form vs. number of partners, MEI and Simples Nacional limits, taxes that do not
  apply to the chosen tax regime, funding sources vs. investment, pessimistic scenario, etc.
- **Dark mode** (remembers the choice and follows the device preference), a **back-to-top** button, fixed header,
  sidebar and footer, and responsive layouts for phone (tables become cards), tablet and desktop.
- **Data-loss protection**: saves on every change and when closing or switching tabs, keeps an automatic backup copy
  and recovers by itself from corrupted data, requests persistent storage from the browser, warns if the same plan is
  open in another tab, reminds the user to download a backup and resumes at the last section.
- Multiple plans, duplicate, export/import (`.json`) and a sample plan.
- Final report following the order and tables of the plan; PDF printing and HTML download.
- **E-mail delivery (optional)**: the plan can be e-mailed to the user, with a copy to the tool's owner, using free
  services (Brevo + Cloudflare Worker). See [`CONFIGURAR-EMAIL.md`](CONFIGURAR-EMAIL.md) (in Portuguese) and the
  [privacy policy](privacidade.html).
- Data is kept in the browser's `localStorage`. Strict CSP and escaping of all typed text.

### Screenshots
| Welcome | Executive Summary | Financial Plan |
|---|---|---|
| ![Welcome](docs/img/01-boas-vindas.png) | ![Executive Summary](docs/img/02-sumario-executivo.png) | ![Financial Plan](docs/img/03-plano-financeiro.png) |

| Review | Final report | Footer contact card |
|---|---|---|
| ![Review](docs/img/04-revisao.png) | ![Final report](docs/img/05-relatorio.png) | ![Contact](docs/img/06-rodape-contato.png) |

| Dark mode | Phone | Tablet |
|---|---|---|
| ![Dark mode](docs/img/07-modo-escuro.png) | <img src="docs/img/08-celular.png" width="220" alt="Phone"> | <img src="docs/img/09-tablet.png" width="260" alt="Tablet"> |

### User manual
1. **Open the site** and read the welcome box. Click **Começar meu plano** (start my plan) or **Ver um plano de exemplo** (see a sample plan) to explore the tool already filled in.
2. **Fill in the sections** from the side menu (on a phone, use the ☰ button), from 1 to 9. The badge next to each section shows how much is complete. Every table explains what to write.
3. **Watch the numbers**: in section 5 (Financial Plan) totals, break-even point, profit margin and return are calculated automatically. Yellow, blue or red notices flag inconsistencies (e.g. MEI limit, or funding lower than the investment).
4. **Your data is saved** automatically in this browser. Use **Planos ▾ → Exportar arquivo (backup)** now and then; to continue on another device, use **Importar arquivo**. You can keep several plans and duplicate them.
5. **Review**: the *Revisão* screen lists what is missing or inconsistent, with a shortcut to each item.
6. **Final report**: enter name, phone and e-mail, tick the consent box and click **Liberar meu relatório**. You can then **Print / Save as PDF**, **Download report (HTML)** or, if delivery is enabled, **Send to my e-mail**.
7. **Extras**: 🌙 toggles dark mode; the ↑ button returns to the top of the page; **Contato** (footer) opens the developer's contact card.

> Tip: the sample plan (Grão & Prosa coffee shop) shows how each table can be filled in. Duplicate it and adapt it to your business.

### Run locally
```
node tools/servir.mjs                  # http://localhost:8080  (test e-mails at /caixa)
node --test "tests/*.test.mjs"         # tests for the calculations and e-mail delivery
```
It also works by opening `index.html` directly in the browser (without e-mail delivery).

### Publish online (GitHub Pages)
1. Push the repository to GitHub. 2. In *Settings → Pages*, choose **Source: GitHub Actions**.
The workflow `.github/workflows/pages.yml` runs the tests and publishes on every push to `main`.

### Updating legal parameters
MEI/Simples limits, company types, useful lives and lists live in [`js/config.js`](js/config.js).
They are **reference** values: check the current legislation with an accountant.

### Structure
| File | Role |
|---|---|
| `js/calc.js` | Calculations and criteria (pure, tested functions) |
| `js/modelo.js` | Data model and normalization of imported plans |
| `js/ui.js` | Screens/forms and live number updates |
| `js/relatorio.js` | Final report |
| `js/app.js` | State, storage, navigation, import/export, e-mail sending |
| `servidor/enviar-email.mjs` | Cloudflare Worker that sends the e-mail (the API key stays only there) |
| `tests/` | Tests using worked financial-plan examples and the e-mail delivery |

### Notes
- EIRELI was abolished in Brazil in 2021 and replaced by SLU; the list of legal forms already reflects this.
- Educational tool: it does not replace the advice of an accountant or consultant.
- License: MIT (see the [LICENSE](LICENSE) file).

---

© 2026 Fernando Cruz · [GitHub](https://github.com/Dimueno)
