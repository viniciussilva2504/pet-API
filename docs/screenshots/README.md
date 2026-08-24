# Regenerar screenshots e GIF

As imagens desta pasta e o `docs/demo.gif` são geradas automaticamente a
partir da aplicação a correr localmente, por um script versionado no
repositório (`scripts/capture/`) — não são editadas à mão.

## Como regenerar

1. Base de dados com dados de demonstração:
   `python manage.py seed_demo_data` (dentro de `backend/`) — cria as contas
   `demo_manager` / `demo_groomer` (senha `Demo12345!`), lojas, serviços,
   clientes, pets e atendimentos de exemplo (incluindo histórico dos
   últimos ~5 meses, para o gráfico da aba "Dados de Atendimento" ter
   vários meses para mostrar). Idempotente, pode ser corrido várias vezes.
2. Backend a correr em `http://127.0.0.1:8000` (`python manage.py runserver`).
3. Frontend a correr em `http://localhost:5173` (`npm run dev`).
4. `cd scripts/capture && npm install && npm run capture` — um script
   [Playwright](https://playwright.dev) (Node.js) controla o Chrome
   instalado na máquina (`channel: 'chrome'`, sem precisar de descarregar
   browsers extra), autentica-se como `demo_manager`, navega pelos ecrãs
   principais, tira um screenshot de cada um e grava vídeo da sessão
   inteira.
5. O vídeo (`.webm`) é convertido para `docs/demo.gif` automaticamente pelo
   próprio script, usando `ffmpeg` (requerido no `PATH`) com geração de
   paleta de 2 passos para manter boa qualidade com tamanho de ficheiro
   razoável.

Ver `scripts/capture/capture.mjs` para a implementação — inclui variáveis
de ambiente opcionais (`BASE_URL`, `OUT_DIR`, `GIF_PATH`, `SKIP_GIF=1` para
só tirar as screenshots sem gravar vídeo).

## Ficheiros

| Ficheiro | Ecrã |
|---|---|
| `login.png` | Ecrã de autenticação |
| `dashboard.png` | Dashboard — Dias de Trabalho (vista gestor) |
| `groomingtime-painel.png` | GroomingTime — Painel de controlo em tempo real |
| `groomingtime-cadastro.png` | GroomingTime — Cadastro de clientes/pets |
| `groomingtime-mensagens.png` | GroomingTime — Mensageria com o cliente |
| `groomingtime-historico.png` | GroomingTime — Histórico consolidado |
| `groomingtime-performance.png` | GroomingTime — Dados de Atendimento (gráfico mensal + detalhe por data) |
| `settings.png` | Configurações — lojas e catálogo de serviços |
| `matrix.png` | Matriz de Groomers (vista gestor) |
| `analytics.png` | Análise de Serviços (vista gestor) |
