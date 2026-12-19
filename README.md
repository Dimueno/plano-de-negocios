[![English](https://img.shields.io/badge/Read_in-English-009C3B?style=flat)](README.en.md)

# Plano de Negócio — passo a passo

🌐 **Site:** https://dimueno.github.io/plano-de-negocios/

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

### Contato do desenvolvedor
[![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=flat&logo=whatsapp&logoColor=white)](https://wa.me/5531999791000)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://linkedin.com/in/nanndocruz)
[![Gmail](https://img.shields.io/badge/Gmail-EA4335?style=flat&logo=gmail&logoColor=white)](mailto:fernandocruzreis@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat&logo=github&logoColor=white)](https://github.com/Dimueno)

---

© 2026 Fernando Cruz · [GitHub](https://github.com/Dimueno)
