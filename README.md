# Transdutor

Conversor de arquivos que roda inteiramente no navegador — imagens, áudio e extração de trilha sonora de vídeos. Sem backend, sem upload, sem instalação.

## Módulos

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
├── README.md
├── LICENSE
└── assets/
    ├── css/
    │   └── styles.css        # tokens de design, layout e componentes
    ├── js/
    │   ├── utils.js           # helpers compartilhados (bytes, escape, PCM)
    │   ├── audio-engine.js    # decodificação + encoders WAV/MP3
    │   ├── image-converter.js # conversão de imagem via Canvas
    │   └── ui.js               # controlador de UI e registro dos módulos
    └── icons/
        └── favicon.svg
```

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
