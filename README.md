# PetGroom Log

**Sistema de gestão para pet grooming** — registo diário de atendimentos,
faturação e comissões, gestão de equipa, análises, e um módulo dedicado
(**GroomingTime**) para controlo em tempo real do atendimento, cadastro de
clientes/pets e mensageria — tudo consolidado numa só aplicação.

![Demonstração do PetGroom Log](docs/demo.gif)

[![Django](https://img.shields.io/badge/Django-4.2-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![DRF](https://img.shields.io/badge/Django%20REST%20Framework-3.15-A30000?logo=django&logoColor=white)](https://www.django-rest-framework.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tests](https://img.shields.io/badge/backend%20tests-119%20passing-4CAF50)](backend)

---

## Índice

- [Sobre o projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades)
  - [Registo de dias de trabalho](#registo-de-dias-de-trabalho)
  - [GroomingTime — controlo, cadastro e mensageria](#groomingtime--controlo-cadastro-e-mensageria)
  - [Gestão e análise (perfil gestor)](#gestão-e-análise-perfil-gestor)
- [Stack tecnológico](#stack-tecnológico)
- [Arquitetura e estrutura do projeto](#arquitetura-e-estrutura-do-projeto)
- [Como correr localmente](#como-correr-localmente)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Testes](#testes)
- [Screenshots e GIF de demonstração](#screenshots-e-gif-de-demonstração)
- [Implantação em produção](#implantação-em-produção)
- [Referência da API](#referência-da-api)
- [Licença](#licença)

---

## Sobre o projeto

O **PetGroom Log** nasceu para resolver um problema real de um pet groomer:
substituir folhas de cálculo por uma aplicação única onde cada dia de
trabalho, cada animal atendido, cada serviço prestado e cada comunicação
com o cliente ficam registados de forma consistente — com cálculo
automático de faturação e comissões, e visão consolidada para quem gere
uma equipa de vários groomers e lojas.

Tem dois perfis de utilizador:

- **Groomer** — regista os seus dias de trabalho, os animais atendidos, os
  serviços prestados, e usa o GroomingTime para conduzir o atendimento do
  início ao fim.
- **Gestor** — vê tudo o que os groomers da equipa registam, gere lojas e
  catálogo de serviços, define comissões, e tem analytics consolidados
  (Matriz de Groomers, Análise de Serviços).

## Funcionalidades

### Registo de dias de trabalho

Cada groomer regista os seus dias de trabalho por loja, com os animais
atendidos e os serviços prestados em cada um. O valor total e a comissão
são calculados automaticamente, com exportação para XLSX.

![Dashboard — Dias de Trabalho](docs/screenshots/dashboard.png)

### GroomingTime — controlo, cadastro e mensageria

Módulo dedicado ao ciclo de vida de um atendimento, acessível pelo botão
**GroomingTime** na barra lateral (abaixo de Configurações), com quatro
áreas:

**Painel** — controlo do atendimento em tempo real: cronómetro,
progressão por etapas (Preparo → Banho → Secagem → Escovagem → Tosquia →
Finalização), aviso automático nos últimos 5 minutos e finalização do
atendimento.

![GroomingTime — Painel](docs/screenshots/groomingtime-painel.png)

**Cadastro** — registo de clientes (tutores) e dos seus pets, com pesquisa
e estatísticas por cliente (nº de pets, atendimentos, total gasto, última
visita).

![GroomingTime — Cadastro](docs/screenshots/groomingtime-cadastro.png)

**Mensagens** — histórico de comunicação com cada cliente (WhatsApp, SMS,
telefone, e-mail ou presencial), com envio automático de aviso "quase
pronto" a partir do Painel e composição manual de mensagens.

![GroomingTime — Mensagens](docs/screenshots/groomingtime-mensagens.png)

**Histórico** — dados consolidados: total de clientes, pets, atendimentos
concluídos e faturação, com a lista completa do histórico de atendimentos.

![GroomingTime — Histórico](docs/screenshots/groomingtime-historico.png)

**Dados de Atendimento** — desempenho mensal do profissional (gráfico de
barras com atendimentos ou faturamento por mês) e o detalhe diário por data;
um gestor pode filtrar por profissional, um groomer só vê o seu próprio
desempenho.

![GroomingTime — Dados de Atendimento](docs/screenshots/groomingtime-performance.png)

### Gestão e análise (perfil gestor)

- **Configurações** — catálogo de lojas e serviços (preços fixos),
  percentagens de comissão por dia normal/complementar.
- **Groomers** — criação e gestão de contas de groomer, atribuição de
  lojas.
- **Matriz** — visão consolidada de sessões, animais, faturação e
  comissão por groomer, num único ecrã.
- **Análise de Serviços** — desempenho por tipo de serviço e por groomer.

<table>
<tr>
<td><img src="docs/screenshots/settings.png" alt="Configurações" /></td>
<td><img src="docs/screenshots/matrix.png" alt="Matriz de Groomers" /></td>
</tr>
<tr>
<td colspan="2"><img src="docs/screenshots/analytics.png" alt="Análise de Serviços" /></td>
</tr>
</table>

## Stack tecnológico

**Backend**
- [Django](https://www.djangoproject.com/) + [Django REST Framework](https://www.django-rest-framework.org/)
- [Simple JWT](https://django-rest-framework-simplejwt.readthedocs.io/) — autenticação por token
- SQLite em desenvolvimento · PostgreSQL em produção (via `DATABASE_URL`)
- [pytest](https://pytest.org) + `pytest-django` — 119 testes automatizados
- `openpyxl` — exportação de relatórios para Excel

**Frontend**
- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vitejs.dev/)
- [TanStack Query](https://tanstack.com/query) — data-fetching e cache
- [React Hook Form](https://react-hook-form.com/) — formulários
- [React Router](https://reactrouter.com/) — routing
- [Zustand](https://zustand-demo.pmnd.rs/) — estado de autenticação (persistido)
- [Tailwind CSS](https://tailwindcss.com/) — design system próprio ("Bauhaus": cores primárias fortes, cantos quase retos, tipografia Inter)
- [Lucide](https://lucide.dev/) — iconografia

## Arquitetura e estrutura do projeto

```
pet-API/
├── backend/
│   ├── config/                  # settings, urls, wsgi (projeto Django)
│   └── apps/
│       ├── accounts/             # utilizadores, JWT, gestão de groomers
│       ├── groomer/               # lojas, serviços, dias de trabalho,
│       │                          #  animais, comissões, matriz, analytics
│       └── groomingtime/          # clientes, pets, atendimentos, mensagens
├── frontend/
│   └── src/
│       ├── api/                   # clientes HTTP por domínio (axios)
│       ├── components/            # componentes partilhados + groomingtime/
│       ├── pages/                 # uma página por rota
│       ├── store/                 # estado global (auth)
│       └── types/                 # tipos TypeScript partilhados
├── docs/                          # screenshots e GIF usados neste README
└── scripts/capture/                # script Playwright que gera as screenshots/GIF
```

Cada app Django expõe o seu próprio `urls.py`/`viewsets.py`/`serializers.py`,
seguindo o mesmo padrão em toda a base de código: permissões por perfil
(`IsAuthenticated` / `IsManager`), querysets filtrados pelo utilizador
autenticado, e `@action` do DRF para operações que não são CRUD simples
(iniciar atendimento, mudar de etapa, notificar cliente, exportar XLSX...).

## Como correr localmente

Pré-requisitos: Python 3.11+, Node.js 18+, npm.

```bash
# 1. Backend
cd backend
python -m venv venv
venv\Scripts\activate          # Windows — em Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env           # ajustar se necessário (funciona com os valores por omissão)
python manage.py migrate
python manage.py runserver     # http://localhost:8000

# 2. Frontend (noutro terminal)
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

Em Windows, o script `start.ps1` na raiz do repositório arranca os dois
servidores de uma vez e abre o browser automaticamente:

```powershell
.\start.ps1
```

## Variáveis de ambiente

Definidas em `backend/.env` (ver `backend/.env.example`):

| Variável | Descrição | Omissão em dev |
|---|---|---|
| `SECRET_KEY` | Chave secreta do Django | chave de desenvolvimento (trocar em produção) |
| `DEBUG` | Modo debug | `True` |
| `ALLOWED_HOSTS` | Hosts permitidos, separados por vírgula | `localhost,127.0.0.1` |
| `CORS_ALLOWED_ORIGINS` | Origens permitidas para CORS | `http://localhost:5173` |
| `DATABASE_URL` | URL de base de dados (Postgres) — ver [Implantação em produção](#implantação-em-produção) | não definida → SQLite local |
| `DOG_API_KEY` / `CAT_API_KEY` | Chaves opcionais para [thedogapi.com](https://thedogapi.com)/[thecatapi.com](https://thecatapi.com) (lista de raças) | vazio (funciona sem, com limites mais baixos) |

## Testes

```bash
cd backend
python -m pytest
```

119 testes cobrindo autenticação, isolamento de dados entre groomers,
regras de negócio de comissão, exportação, e todo o ciclo de vida do
GroomingTime (cadastro, controlo de atendimento, mensageria, histórico
consolidado).

## Screenshots e GIF de demonstração

As imagens em `docs/screenshots/` e o `docs/demo.gif` deste README são
gerados automaticamente por um script [Playwright](https://playwright.dev)
— não são editadas à mão. Com o backend e o frontend a correr localmente:

```bash
cd backend && python manage.py seed_demo_data   # dados de demo idempotentes
cd scripts/capture
npm install
npm run capture
```

O script autentica-se como `demo_manager`, navega por todos os ecrãs
principais (incluindo as cinco áreas do GroomingTime), tira uma screenshot
de cada um para `docs/screenshots/`, grava vídeo da sessão inteira e
converte-o para `docs/demo.gif` (via `ffmpeg`, requerido no `PATH`). Ver
`scripts/capture/capture.mjs` para detalhes e `docs/screenshots/README.md`
para a lista de ficheiros gerados.

## Implantação em produção

Por omissão, a app usa SQLite (ficheiro local — adequado só para
desenvolvimento). Para produção, define a variável de ambiente
`DATABASE_URL` e o Django passa a usar PostgreSQL automaticamente, sem
qualquer alteração de código:

```
DATABASE_URL=postgres://utilizador:senha@host:5432/nome_da_bd
```

Checklist antes de publicar:

- [ ] `DEBUG=False`
- [ ] `ALLOWED_HOSTS` e `CORS_ALLOWED_ORIGINS` com o domínio real
- [ ] `SECRET_KEY` gerada de raiz (não a de desenvolvimento)
- [ ] `DATABASE_URL` a apontar para uma instância PostgreSQL gerida
- [ ] `python manage.py migrate` corrido contra essa base de dados
- [ ] `npm run build` no frontend e servir o conteúdo estático de `frontend/dist/`

## Referência da API

Todos os endpoints exigem autenticação JWT (`Authorization: Bearer <token>`),
exceto login/registo.

| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/auth/token/` | Login (obter access/refresh token) |
| `POST` | `/api/auth/token/refresh/` | Renovar access token |
| `POST` | `/api/auth/register/` | Criar conta de groomer |
| `GET` | `/api/auth/me/` | Perfil do utilizador autenticado |
| `GET/POST` | `/api/auth/groomers/` | Listar/criar groomers *(gestor)* |
| `GET/POST` | `/api/stores/` · `/api/services/` | Lojas e catálogo de serviços |
| `GET/POST` | `/api/sessions/` | Dias de trabalho |
| `GET` | `/api/sessions/export/` | Exportar dias de trabalho para XLSX |
| `GET/POST` | `/api/animals/` | Animais atendidos num dia de trabalho |
| `GET` | `/api/matrix/` | Matriz consolidada por groomer *(gestor)* |
| `GET` | `/api/analytics/services/` | Análise por serviço *(gestor)* |
| `GET/PATCH` | `/api/commission-settings/` | Percentagens de comissão |
| `GET/POST` | `/api/groomingtime/clients/` · `/pets/` | Cadastro de clientes e pets |
| `GET/POST` | `/api/groomingtime/appointments/` | Agendamentos/atendimentos |
| `POST` | `/api/groomingtime/appointments/{id}/start/` | Iniciar atendimento |
| `POST` | `/api/groomingtime/appointments/{id}/set-step/` | Avançar etapa do serviço |
| `POST` | `/api/groomingtime/appointments/{id}/notify/` | Notificar cliente (regista mensagem) |
| `POST` | `/api/groomingtime/appointments/{id}/finish/` | Concluir atendimento |
| `GET/POST` | `/api/groomingtime/messages/` | Histórico de mensagens |
| `GET` | `/api/groomingtime/summary/` | Totais e histórico consolidado |

## Licença

Ainda não definida — a definir pelo autor do projeto.
