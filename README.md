# Transdutor

Conversor de arquivos que roda inteiramente no navegador — imagens, áudio e extração de trilha sonora de vídeos. Sem backend, sem upload, sem instalação.

Navegação em abas: cada tipo de conversão fica em um painel próprio. No desktop as abas aparecem como um seletor no topo; no mobile viram uma barra de navegação fixa na parte inferior, no estilo dos apps nativos de iOS e Android.

## Módulos

Depois de converter, cada módulo mostra um preview do resultado — a imagem convertida aparece em miniatura, e o áudio (dos módulos Áudio e Vídeo → Áudio) vem com um player nativo para ouvir antes de baixar.

| Módulo | Entrada | Saída |
|---|---|---|
| Imagem | PNG, JPG, WEBP, GIF, BMP | PNG, JPG, WEBP |
| Áudio | MP3, WAV, OGG, M4A, FLAC (o que o navegador conseguir decodificar) | WAV, MP3 |
| Vídeo | MP4, WEBM, MOV, MKV, AVI | MP4, WEBM, GIF |
| Vídeo → Áudio | MP4, WEBM, MOV, MKV (arquivos locais) | WAV, MP3 |
| Legenda | Vídeo + .SRT (adicionar) · Vídeo com legenda embutida (extrair) | MP4/MKV com legenda · SRT/VTT |

## Como funciona

Tudo acontece no cliente, com APIs nativas do navegador (mais uma biblioteca client-side para vídeo):

- **Imagem** — `Canvas API` (desenha o arquivo em um canvas e exporta no formato escolhido).
- **Áudio / Vídeo → Áudio** — `Web Audio API` (`decodeAudioData`) para decodificar, e um encoder MP3 puro em JavaScript ([lamejs](https://github.com/zhuker/lamejs), via CDN) para gerar o `.mp3`. O `.wav` é escrito manualmente em PCM 16-bit.
- **Vídeo** — [FFmpeg.wasm](https://ffmpegwasm.netlify.app/) (o FFmpeg de verdade, compilado para WebAssembly), carregado sob demanda na primeira conversão. É o único módulo que baixa algo relevante de uma CDN (o motor tem ~30 MB) e que pode demorar, já que a recodificação de vídeo é pesada mesmo rodando no navegador.
- **Legenda** — também via FFmpeg.wasm (reaproveita o mesmo motor do módulo Vídeo). Adicionar legenda é um remux com `-c copy` (sem recodificar vídeo/áudio), por isso é rápido; a legenda entra como faixa independente (`mov_text` em MP4, `srt` em MKV), não gravada nos pixels. Extrair também é direto, mas só funciona se o vídeo já tiver uma faixa de legenda embutida.

Nenhum arquivo é enviado para nenhum servidor — a conversão acontece localmente, no seu navegador.

## Estrutura do projeto

```
transdutor/
├── index.html
├── manifest.json          # ícone e nome para "Adicionar à tela inicial" (Android)
├── README.md
├── LICENSE
└── assets/
    ├── css/
    │   └── styles.css        # tokens de design, layout, abas e componentes
    ├── js/
    │   ├── utils.js           # helpers compartilhados (bytes, escape, PCM)
    │   ├── audio-engine.js    # decodificação + encoders WAV/MP3
    │   ├── image-converter.js # conversão de imagem via Canvas
    │   ├── video-converter.js # conversão de vídeo + legendas via FFmpeg.wasm (módulo ES)
    │   ├── subtitle-module.js # controla o módulo Legenda (dois arquivos, dois modos)
    │   └── ui.js               # abas, controlador de UI e registro dos módulos
    └── icons/
        ├── favicon.svg
        ├── apple-touch-icon.png  # ícone para a tela inicial no iOS
        ├── icon-192.png          # ícones do manifest (Android)
        └── icon-512.png
```

## Mobile (iOS/Android)

- Abas viram uma barra fixa na parte inferior da tela em telas estreitas, com área de toque confortável e respeitando o "notch"/home indicator do iPhone (`env(safe-area-inset-*)`).
- `viewport-fit=cover` + meta tags de `apple-mobile-web-app-*` e `mobile-web-app-capable` permitem adicionar o site à tela inicial no iOS e no Android com ícone e nome próprios.
- Estados de `:hover` só se aplicam em dispositivos com ponteiro de verdade (`@media (hover: hover)`), evitando o efeito de botão "grudado" depois de um toque.

## Rodando localmente

Não há build nem dependências para instalar. Basta abrir o `index.html` direto no navegador, ou servir a pasta com qualquer servidor estático:

```bash
# Python
python3 -m http.server 8000

# Node
npx serve .
```

Depois acesse `http://localhost:8000`.

## Publicando no GitHub Pages

1. Suba este repositório para o GitHub.
2. Vá em **Settings → Pages**.
3. Em **Source**, selecione a branch (ex.: `main`) e a pasta raiz (`/`).
4. Salve — o site fica disponível em `https://<seu-usuário>.github.io/<nome-do-repositório>/`.

## Compatibilidade

Depende de `Canvas API`, `Web Audio API` e `WebAssembly` (para o encoder de MP3 e para o FFmpeg.wasm). Funciona em navegadores modernos (Chrome, Edge, Firefox, Safari recentes). A extração de áudio de vídeo (Módulo 04) tem suporte mais consistente no Chrome. O módulo de conversão de formato de vídeo (Módulo 03) é o mais pesado — funciona melhor em desktop, no Chrome ou Edge; vídeos grandes/longos podem esgotar a memória disponível, especialmente em celulares.

## Licença

MIT — veja [LICENSE](./LICENSE).
