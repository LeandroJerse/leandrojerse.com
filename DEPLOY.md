# Deploy — leandrojerse.com

Site estático (Astro). Hospedagem: **Vercel**. Domínio: **GoDaddy**.

## 1. Publicar o código
1. Enviar a branch e abrir o PR para `main` (feito por Leandro ou com aprovação dele).
2. Depois do merge, `main` é a branch de produção.

## 2. Criar o projeto na Vercel
1. vercel.com → **Add New → Project** → importar `LeandroJerse/leandrojerse.com`.
2. A Vercel detecta Astro e o `bun.lock`. Conferir:
   - Install command: `bun install`
   - Build command: `bun run build`
   - Output directory: `dist`
   - Node.js: **24.x** (Settings → General). O Astro 7 exige Node ≥ 22.23.4.
3. **Deploy.** A URL `*.vercel.app` gerada serve de prévia.

## 3. Ligar o domínio
1. Projeto na Vercel → **Settings → Domains** → adicionar `leandrojerse.com` e `www.leandrojerse.com` (deixar `www` redirecionando para o domínio sem `www`).
2. A Vercel mostra os registros DNS exatos para cada domínio. **Copie os valores dessa tela**; eles podem mudar e não devem ser copiados de outro lugar.
3. GoDaddy → **Meus produtos → leandrojerse.com → DNS → Gerenciar DNS**:
   - Apagar os registros `A` de `@` que a GoDaddy cria (página de estacionamento) e o `CNAME` de `www` que aponta para a GoDaddy.
   - Criar o registro `A` de `@` e o `CNAME` de `www` com os valores que a Vercel mostrou.
   - Não mexer em `NS`, `SOA` nem em registros de e-mail (`MX`, `TXT` de SPF) se existirem.
4. Voltar à Vercel e esperar o domínio ficar **Valid Configuration**. A propagação costuma levar minutos, às vezes algumas horas. O HTTPS é emitido automaticamente.

## 4. Conferir depois de no ar
- `https://leandrojerse.com`, `https://leandrojerse.com/arquivo`, `https://leandrojerse.com/llms.txt`, `https://leandrojerse.com/projetos/tcc-visem`.
- Lighthouse no domínio real (o resultado local foi 89 mobile / 99 desktop em desempenho, 100 nas demais).
- Trocar o currículo placeholder: substituir `public/media/curriculo-leandro-marques.pdf` e fazer push; a Vercel publica sozinha.

## 5. Atualizar a lista do `/arquivo`
`bun tools/fetch-repos.ts` regera `src/data/repos.json` a partir do GitHub (precisa do `gh` autenticado). Commit e push.
