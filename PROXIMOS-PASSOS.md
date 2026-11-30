# Próximos passos — o que falta para subir e anunciar

Documento de passagem entre máquinas. O estado item a item está no
[ROADMAP.md](ROADMAP.md); aqui fica só **o que falta**, em ordem, e o que
depende de quem.

Conferido em 30/11/2026 contra a `main`, rodando de verdade: 318 testes em 20
arquivos, `lint:check` limpo nos dois pacotes, build do frontend ok.

---

## De código, não falta nada

Fase 0, Fase 1 e Fase 2 estão prontas no código. O que resta são valores e
contas que só o responsável consegue gerar.

O item mais perto de "código" é o **0.10**, e nem ele é: `backend/scripts/backup.js`
e `restore.js` existem, e a restauração já foi provada contra uma cópia da
produção, fiel nas 7 coleções. O que falta é o **agendamento** — hoje o backup
só acontece se alguém rodar o comando. No Render isso é um serviço do tipo
`cron`, que o `render.yaml` ainda não declara.

É o risco mais urgente da lista: já existem dados financeiros de gente real no
Atlas.

---

## O resto é conta, chave e domínio

Nada abaixo é programação. São valores que só o responsável pela conta
consegue gerar.

| # | O que fazer | Onde | Destrava |
| - | ----------- | ---- | -------- |
| 0.1 | Trocar `plan: free` por `plan: starter` no `render.yaml` (~US$ 7/mês) e confirmar no painel | serviço `gestao-app-api` | a primeira visita deixa de esperar ~50s |
| 0.10 | Declarar um serviço `cron` no `render.yaml` chamando `backend/scripts/backup.js`, e guardar o resultado fora do Render | infra | backup que acontece sozinho |
| 0.4 | `SENTRY_DSN` | serviço da API | erro 500 em produção chega notificado |
| 0.5 | `VITE_POSTHOG_KEY` (e `VITE_POSTHOG_HOST` se quiser dados na UE) | site estático | medir o funil do anúncio |
| 0.2 / 0.3 | Domínio verificado num provedor de e-mail, depois `MAIL_PROVIDER`, `MAIL_API_KEY`, `MAIL_FROM` | serviço da API | recuperação de senha e confirmação de cadastro funcionarem |
| 0.7 | Preencher as 14 marcações laranja das telas (9 em `/privacy`, 5 em `/terms`) e mandar para revisão jurídica | código + advogado | exigência das plataformas de anúncio e da LGPD |
| 2.2 | Conta Asaas, depois `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` e `ASAAS_ENV` | serviço da API | receber pagamento |
| 2.3 | `PAYWALL_ENABLED=true` | serviço da API | começar a cobrar |

### Três armadilhas

**`VITE_*` é lido em tempo de BUILD.** Mudar a chave do PostHog e só reiniciar
o serviço não tem efeito nenhum: precisa de **novo deploy**.

**O `.env` local aponta para produção.** Em qualquer máquina, rodar script ou
teste com ele atinge a base real. O `restore` exige a URI como argumento
justamente por isso.

**`PAYWALL_ENABLED` vazio deixa tudo aberto.** É o padrão, e é proposital: com
ele ligado antes da conta Asaas existir, a pessoa vê o convite para assinar e
não tem como pagar.

---

## O mínimo para ligar o primeiro anúncio

Em ordem, e o porquê de cada um não poder ser pulado:

1. **0.1, o plano pago do Render.** Anúncio que cai em tela parada perde o
   visitante antes de qualquer funcionalidade existir. Tudo o mais é inútil sem
   isto.
2. **Domínio + e-mail (0.2).** Sem envio real, quem esquece a senha vira perda
   definitiva — e no tráfego pago isso é dinheiro já gasto.
3. **0.5, o PostHog.** Sem o funil, não dá para saber se o anúncio converteu.
   Anunciar sem medir é jogar dinheiro no escuro.
4. **0.7, termos e privacidade.** Exigência das plataformas e da LGPD.

O Sentry (0.4) e a rotina de backup (0.10) entram junto com o 0.1: são rápidos,
diminuem risco, e o 0.10 é o mais urgente de todos porque o dado real já está lá.

**O paywall pode ficar desligado no começo.** Rode o anúncio, olhe o funil, e
ligue a cobrança quando souber onde as pessoas desistem. O código está pronto
para os dois cenários.

---

## Pegando o projeto em outra máquina

```bash
git clone https://github.com/luandaufenbach/Gestao-App.git
```

```bash
cd Gestao-App/backend && npm ci && cd ../frontend && npm ci
```

Falta só o `backend/.env`, que é ignorado pelo git. Copie por canal seguro —
**nunca pelo git nem por mensagem**. O `backend/.env.example` lista todas as
variáveis com explicação de cada uma.

O que já viaja no repositório: o código, o `CLAUDE.md` com as regras que não se
negociam, o `ROADMAP.md` com o estado de cada item, o design system em
`.claude/skills/gestaoapp-design/` e as definições de agente em
`.claude/agents/`.

---

## Depois do anúncio

A aposta grande é o **3.1, leitura do QR code do cupom fiscal**. O roteiro manda
validar antes de prometer: cada SEFAZ estadual tem portal próprio, não existe
API federal única e gratuita, e raspagem quebra. Faça a prova de conceito com
cupons reais de um estado só — se a taxa de acerto não passar de 80%, é melhor
saber antes de vender o recurso.
