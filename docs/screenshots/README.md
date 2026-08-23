# Regenerar screenshots e GIF

As imagens desta pasta e o `docs/demo.gif` são geradas automaticamente a
partir da aplicação a correr localmente — não são editadas à mão.

## Como foram geradas

1. Base de dados com dados de demonstração:
   `python manage.py seed_demo_data` — cria as contas `demo_manager` /
   `demo_groomer` (senha `Demo12345!`), lojas, serviços, clientes, pets e
   atendimentos de exemplo. Idempotente, pode ser corrido várias vezes.
2. Backend a correr em `http://127.0.0.1:8000` (`python manage.py runserver`).
3. Frontend a correr em `http://localhost:5180` (`npm run dev -- --port 5180`).
4. Um script [Playwright](https://playwright.dev) (Node.js) controla o
   Chrome instalado na máquina (`channel: 'chrome'`, sem precisar de
   descarregar browsers extra), navega pelos ecrãs principais, tira um
   screenshot de cada um e grava vídeo da sessão inteira.
5. O vídeo (`.webm`) é convertido para `docs/demo.gif` com `ffmpeg`,
   usando geração de paleta de 2 passos para manter boa qualidade com
   tamanho de ficheiro razoável:

   ```bash
   ffmpeg -i video.webm -vf "fps=10,scale=960:-1:flags=lanczos,palettegen" palette.png
   ffmpeg -i video.webm -i palette.png \
     -filter_complex "fps=10,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse" \
     demo.gif
   ```

Esta ferramenta (Playwright) é usada só para gerar material do README —
não é uma dependência do projeto e não fica instalada no repositório.

## Ficheiros

| Ficheiro | Ecrã |
|---|---|
| `login.png` | Ecrã de autenticação |
| `dashboard.png` | Dashboard — Dias de Trabalho (vista gestor) |
| `groomingtime-painel.png` | GroomingTime — Painel de controlo em tempo real |
| `groomingtime-cadastro.png` | GroomingTime — Cadastro de clientes/pets |
| `groomingtime-mensagens.png` | GroomingTime — Mensageria com o cliente |
| `groomingtime-historico.png` | GroomingTime — Histórico consolidado |
| `settings.png` | Configurações — lojas e catálogo de serviços |
| `matrix.png` | Matriz de Groomers (vista gestor) |
| `analytics.png` | Análise de Serviços (vista gestor) |
