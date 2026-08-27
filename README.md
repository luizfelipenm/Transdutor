# Transdutor

Conversor de arquivos que roda inteiramente no navegador — imagens, áudio e extração de trilha sonora de vídeos. Sem backend, sem upload, sem instalação.

Navegação em abas: cada tipo de conversão fica em um painel próprio. No desktop as abas aparecem como um seletor no topo; no mobile viram uma barra de navegação fixa na parte inferior, no estilo dos apps nativos de iOS e Android.

## Módulos

Depois de converter, cada módulo mostra um preview do resultado — a imagem convertida aparece em miniatura, e o áudio (dos módulos Áudio e Vídeo → Áudio) vem com um player nativo para ouvir antes de baixar.

| Módulo | Entrada | Saída |
|---|---|---|
| Imagem | PNG, JPG, WEBP, GIF, BMP | PNG, JPG, WEBP |
| Áudio | MP3, WAV, OGG, M4A, FLAC (o que o navegador conseguir decodificar) | WAV, MP3 |
| Vídeo → Áudio | MP4, WEBM, MOV, MKV (arquivos locais) | WAV, MP3 |

## Como funciona

Tudo acontece no cliente, com APIs nativas do navegador:

- **Imagem** — `Canvas API` (desenha o arquivo em um canvas e exporta no formato escolhido).
- **Áudio / Vídeo → Áudio** — `Web Audio API` (`decodeAudioData`) para decodificar, e um encoder MP3 puro em JavaScript ([lamejs](https://github.com/zhuker/lamejs), via CDN) para gerar o `.mp3`. O `.wav` é escrito manualmente em PCM 16-bit.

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

Depende de `Canvas API`, `Web Audio API` e `WebAssembly` (para o encoder de MP3). Funciona em navegadores modernos (Chrome, Edge, Firefox, Safari recentes). A extração de áudio de arquivos de vídeo (Módulo 03) tem suporte mais consistente no Chrome.

## Licença

MIT — veja [LICENSE](./LICENSE).
