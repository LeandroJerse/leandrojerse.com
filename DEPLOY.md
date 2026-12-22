# Deploy de leandrojerse.com

A Vercel publica o projeto leandrojerse-portfolio a partir da main no GitHub. O filtro de build da Vercel ignora as demais branches.

1. Trabalhe em uma branch de desenvolvimento e incorpore a main atual antes de abrir o PR.
2. Rode bun run test e bun run build. Preserve o PDF público revisado e o teste de confidencialidade.
3. Envie a branch ao GitHub e faça merge do PR na main quando a versão estiver pronta para produção.
4. Confira o deploy na Vercel, a home, /arquivo, /llms.txt, o currículo e /projetos/tcc-visem em HTTPS.

Para atualizar o currículo, remova nomes internos e revise o arquivo antes de atualizar o SHA-256 em tests/confidentiality.test.ts. Nunca envie o PDF privado ao repositório público.

O DNS continua na GoDaddy. As páginas são arquivos estáticos; só `/api/ask` (a IA da coruja) roda como função. O adaptador da Vercel escreve tudo em `.vercel/output`.

Com `GEMINI_API_KEY` nas variáveis de ambiente da Vercel, a função usa o Gemini (`GEMINI_MODEL` troca o modelo; padrão `gemini-3.5-flash-lite`). Sem ela, usa o AI Gateway com o OIDC do projeto. Nenhuma chave fica no repositório, e trocar uma variável só vale no deploy seguinte. Sem crédito ou com o modelo fora do ar, a coruja responde pelas regras.

A publicação ocorre após o push na main e o sucesso dos testes e do build. Alterações locais e commits sem push permanecem fora de produção.
