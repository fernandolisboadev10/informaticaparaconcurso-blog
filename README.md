# informaticaparaconcurso.com.br

Blog Informática para Concurso, feito em Astro e publicado na Vercel. Migrado do WordPress.

```bash
npm install
npm run dev      # servidor local
npm run build    # gera dist/
npm run migrate  # baixa posts, páginas e mídia do WordPress (informaticaparaconcurso.com.br)
```

O arquivo `public/CNAME` aponta para `informaticaparaconcurso.com.br`.

## Oferta do Banco de Questões

`/questoes/` oferece cinco questões grátis. O banco com 882 questões é consultado em `/questoes/treinar/` após a confirmação da compra. O Gerador de Questões fica na área do aluno como opção de estudo com IA.

1. Conecte o banco Neon dedicado ao projeto na Vercel como `PRACTICE_DATABASE_URL`. Aplique `db/practice-neon.sql`, `db/practice-password.sql` e `db/practice-checkout.sql`, nessa ordem. Exporte o banco com `node scripts/export-practice-bank.mjs CAMINHO_FORA_DE_DIST/practice-bank.sql` e execute o SQL gerado. Ele exige exatamente 882 questões.
2. O aluno cria a conta com e-mail e senha antes da compra. O envio de e-mails é opcional para recuperar a senha. Para ativá-lo, configure `PRACTICE_EMAIL_PROVIDER` (`brevo` ou `resend`), `PRACTICE_EMAIL_FROM` e `PRACTICE_EMAIL_API_KEY` em **Settings → Environment Variables** na Vercel.
3. Configure `HOTMART_PRACTICE_HOTTOK`, `HOTMART_PRACTICE_PRODUCT_ID` e `HOTMART_PRACTICE_OFFER_CODE` como variáveis do servidor na Vercel. Cadastre `https://informaticaparaconcurso.com.br/api/webhooks/hotmart` na Hotmart. Use webhook 2.0.0 e os eventos de compra aprovada, completa, cancelada, reembolsada e chargeback.
4. Na oferta Hotmart, configure R$ 9,90 em pagamento único e a página externa de pós-venda `https://informaticaparaconcurso.com.br/questoes/treinar/`. O acesso é vitalício. Para liberar o treino, o webhook confere a referência `sck` criada para a conta e o e-mail informado no pagamento.
5. Configure `PUBLIC_PRACTICE_HOTMART_CHECKOUT_URL` em Production e faça um novo deploy. A URL deve usar HTTPS no domínio `pay.hotmart.com`. Inicie a compra de teste no Banco de Questões para registrar o vínculo antes de redirecionar à Hotmart.

## Mover a pasta do projeto

Mova a pasta inteira, incluindo o `.git` oculto e o `.env` local. Abra o novo local como projeto no Codex ou no editor. O hook local de `pre-commit` usa `scripts/stamp-updated.mjs` dentro do projeto.

Se houver cópias de trabalho vinculadas listadas em `git worktree list`, rode `git worktree repair` na nova raiz para reconectá-las. Em seguida, confira `git status --short --branch` na raiz e em cada cópia em uso.
