# Banco de questões — projeto separado

Esta pasta preserva o banco de questões, cadastro, login, recuperação de senha, progresso, revisão de erros e checkout da Hotmart para continuar o desenvolvimento como app. É um projeto Astro independente do site editorial; ainda não é um aplicativo nativo.

## Executar

Requer Node.js 22.12 ou superior. Dentro desta pasta:

```powershell
npm ci
Copy-Item .env.example .env
npm run dev -- --background
```

Preencha `.env` com a configuração do projeto. Use `npm run astro -- dev status`, `npm run astro -- dev logs` e `npm run astro -- dev stop` para gerenciar o servidor. `npm run build` gera o frontend. As APIs em `api/` são funções Vercel e precisam desse ambiente para validar login e checkout de ponta a ponta; o servidor Astro isolado serve somente o frontend.

## Organização

- `src/pages/questoes.astro`: apresentação do banco e degustação de questões.
- `src/pages/questoes/treinar.astro`: área do aluno atual, com login por e-mail e senha, compra e treino.
- `src/pages/questoes/aluno.astro`: implementação anterior, com login por link do Supabase, preservada.
- `src/scripts/` e `src/server/`: interface, autenticação, sessões e acesso ao banco.
- `api/practice.mjs`: API do app, incluindo a criação da sessão de checkout.
- `api/webhooks/hotmart.mjs`: confirmação e revogação de acesso pela Hotmart no banco Neon.
- `db/`: esquema e migrações SQL do banco atual.
- `supabase/`: implementação e migrações da integração anterior, com seus testes.
- `src/data/quizzes/`, `practice-bank.mjs`, `practice-subject*` e `posts.json`: cópia independente do acervo e dos metadados usados na seleção de questões. Alterações futuras no blog não alteram automaticamente esta cópia.
- `referencia/questoes.astro`: cópia exata da antiga página pública antes da separação.

As questões dos artigos continuam no site editorial. Nenhuma conta, compra ou registro de progresso foi apagado ou exportado: esses dados permanecem nos serviços existentes. Não há credenciais incluídas nesta pasta.

A exportação local contém 894 questões: o contador anterior de 882 não incluía 12 questões do artigo `questoes-cebraspe-informatica`. O contador e o mapeamento por assunto desta cópia foram ajustados ao acervo preservado; o banco remoto não foi atualizado. Os scripts de adições preservam o histórico de migração e não são necessários para a importação completa.

## Banco e publicação futura

Para preservar contas e progresso, configure o app com o mesmo banco existente. Não reaplique os scripts de criação em um banco já configurado. Em uma instalação nova, revise e aplique `practice-neon.sql`, importe as questões, depois aplique `practice-password.sql`, `practice-manual-grants.sql`, `practice-checkout.sql` e `practice-subjects.sql`. Os scripts `export-practice-*.mjs` geram SQL local; `apply-practice-migrations.mjs` foi preservado, mas só deve ser executado quando se deseja alterar o banco conectado.

```powershell
npm run export:bank
node scripts/export-practice-subjects.mjs db/practice-subjects.sql
npm test
```

Para publicar separadamente na Vercel, selecione `app-questoes` como Root Directory, use o framework Astro e configure as variáveis de `.env.example`. Defina `PRACTICE_SITE_ORIGIN` para a origem exata do app (sem caminho ou barra final), configure a URL pública do checkout e o webhook da Hotmart para `https://DOMINIO-DO-APP/api/webhooks/hotmart`. A página de pós-venda da oferta deve ser `https://DOMINIO-DO-APP/questoes/treinar/`. Se usar o login anterior, ajuste também as URLs de retorno permitidas no Supabase para `/questoes/aluno/`.

Os links de leitura das questões apontam para o site editorial. As URLs antigas do banco no site editorial redirecionam temporariamente para o Gerador de questões, sem expor o código ou as APIs deste projeto. Esta separação não publica o app nem altera configurações remotas da Hotmart ou dos bancos.
