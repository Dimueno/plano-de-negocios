[![Português](https://img.shields.io/badge/Leia_em-Português_(BR)-009C3B?style=flat)](README.md)

# Business Plan — step by step

🌐 **Live site:** https://dimueno.github.io/plano-de-negocios/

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

### Developer contact
[![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=flat&logo=whatsapp&logoColor=white)](https://wa.me/5531999791000)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://linkedin.com/in/nanndocruz)
[![Gmail](https://img.shields.io/badge/Gmail-EA4335?style=flat&logo=gmail&logoColor=white)](mailto:fernandocruzreis@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat&logo=github&logoColor=white)](https://github.com/Dimueno)

---

© 2026 Fernando Cruz · [GitHub](https://github.com/Dimueno)
