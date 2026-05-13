# Passo a passo — do zero ao sistema no ar

Tempo estimado: **~30 minutos**.

## Etapa 1 · Criar projeto no Supabase (5 min)

1. Entrar em https://app.supabase.com
2. **New project** → nome `amv-sistema` → região São Paulo → criar senha do banco (anote).
3. Aguardar provisionamento (~2 min).
4. Na barra lateral, abrir **SQL Editor** → **New query**.
5. Copiar **todo o conteúdo** de `supabase/schema.sql` deste projeto e clicar em **Run**.
6. Verificar em **Table editor** se as tabelas `clientes`, `projetos`, `protocolos`, `financeiro`, `itens_catalogo`, `orcamentos`, `orcamento_itens` apareceram.
7. Ir em **Project Settings → API** e copiar:
   - `Project URL`
   - `anon public key`

## Etapa 2 · Criar repositório no GitHub (5 min)

1. https://github.com/new → criar repo `amv-sistema` (privado se preferir).
2. Abrir um terminal na pasta `amv-sistema/`:

```bash
git init
git add .
git commit -m "feat: sistema inicial AMV"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/amv-sistema.git
git push -u origin main
```

## Etapa 3 · Deploy no Vercel (5 min)

1. https://vercel.com → **Add New → Project**.
2. Selecionar `amv-sistema` da lista de repos.
3. Em **Environment Variables**, adicionar:
   - `NEXT_PUBLIC_SUPABASE_URL` = URL copiada do Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon key
4. Clicar em **Deploy**.
5. Quando concluído, copiar a URL final (ex.: `https://amv-sistema.vercel.app`).

## Etapa 4 · Configurar Auth no Supabase (2 min)

1. Voltar ao Supabase → **Authentication → URL Configuration**.
2. Em **Site URL**, colar a URL do Vercel.
3. Em **Redirect URLs**, adicionar a mesma URL e também `http://localhost:3000` para testes locais.
4. (Opcional) Desabilitar **Confirm email** em **Authentication → Providers → Email** para criar contas sem confirmação durante os primeiros testes.

## Etapa 5 · Criar seu usuário (1 min)

Opção A — pela tela de login:
1. Abrir a URL do Vercel.
2. Clicar em "Não tem conta? Criar agora".
3. Cadastrar e fazer login.

Opção B — direto no Supabase:
1. **Authentication → Users → Add user → Create new user**.

## Pronto!

A partir de agora:
- Acesse o sistema pela URL do Vercel.
- Todo `git push` no GitHub atualiza o sistema automaticamente.
- Para alterar o banco, use o SQL Editor do Supabase.

## Troubleshooting

- **Erro "Invalid login credentials"**: verifique se confirmou o e-mail (ou desabilite a confirmação).
- **Tela branca após login**: confirmar que as duas variáveis `NEXT_PUBLIC_*` estão no Vercel **e** redeploy.
- **PDF não baixa**: o gerador roda no navegador; verifique se o bloqueador de pop-ups não interferiu.
