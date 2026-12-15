# Landing do Vinco

Página estática em português com Astro e GSAP. Tem três partes, com abertura ilustrada, exemplos interativos de notas, quadros e bancos de dados, e instruções para começar no Linux.

## Rodar localmente

A partir da raiz do repositório:

```sh
cd landing
bun install --frozen-lockfile
bun run dev
```

Use `bun run build` para gerar `dist/` e `bun run preview` para conferir esse build localmente.
Use `bun run check` para compilar e verificar a saída estática com um domínio de teste.

## Publicar na Vercel

Importe o repositório, selecione `landing` em **Root Directory** e use o preset **Astro**. O arquivo `vercel.json` define a instalação com Bun, o comando de build e a pasta `dist`. O site é estático e pode ser publicado sem adaptador do Astro.

- `VINCO_DOWNLOAD_URL` pode apontar para o AppImage publicado. Sem a variável, o botão **Ver versões para Linux** abre a página de releases do Vinco. Confirme que ela contém o binário antes de anunciar o download.
- `SITE_URL` pode receber a URL canônica completa do site. A Vercel também fornece o domínio de produção pela variável `VERCEL_PROJECT_PRODUCTION_URL`, quando habilitada.

Ajuste as variáveis antes do build. Veja o [guia da Vercel no Astro](https://docs.astro.build/en/guides/deploy/vercel/).

## Referência e assets

O [Two26 Studio](https://two26.studio/) serviu de referência para o ritmo e a composição. O logotipo e a marca vêm de `packages/frontend/brand`. Os exemplos do produto foram montados em HTML para demonstrar os três modos com conteúdo fictício.

A capa de compartilhamento deriva de `docs/assets/vinco-cover.png`. A ilustração `src/assets/caminhada.png` foi criada com a ferramenta integrada ImageGen. O vídeo `public/caminhada.mp4` foi gerado no Google Flow com Omni 1.2 Flash. Os [prompts dos assets](prompts.md) acompanham o projeto.
