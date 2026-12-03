# Refatoração do banco de dados: decisões e mudanças (v1.0)

> **Nota de vigência (27/11/2026):** este documento é um registro histórico do banco na época em que foi escrito. O schema vigente é o `database/001_schema.sql`, com quatro tabelas (`usuario`, `events`, `extracao`, `favorito`). Referências a `email_associado`, às tabelas `admins` e `extraction_logs` e às colunas antigas de `extracao` (`message_id`, `thread_id`, `body_hash`, `json_output`) não refletem o schema atual. A partir do E6, o favorito usa `id_aluno UUID`; veja [`favoritos-anonimos.md`](../../reports/technical/favoritos-anonimos.md).

Documento de mudanças do banco combinado na retrospectiva da Sprint 4 (30/10/2026): registra **o que mudou**, **por quê**, **o que ficou de fora** e **o que foi mexido em código de outras pessoas**. Complementa [`migracao-postgresql.md`](migracao-postgresql.md) (o backend em PostgreSQL) e [`paginacao-eventos.md`](../../reports/technical/paginacao-eventos.md) (IESI-71/70). Esses dois chegam à develop junto com a branch `refactor/banco-testes-seed` (ver o estado na seção 1).

**Fontes:** Backlog v3 (DoD D1–D10, riscos), Resumo da Sprint Planning 02, modelo relacional e EER do projeto, schema do José (`Banco-de-dados-completo`).
**Regra usada:** a user story manda; na falta dela, o modelo relacional/EER; na falta dos dois, a menor mudança que não quebra nada. Cada task só faz o que a própria task pede.

## 1. Linha do tempo

| Entrega | Quem | O que é | Situação |
|---------|------|---------|----------|
| IESI-56 / IESI-57 | Bruno | tabela de eventos e massa de 20 eventos (versão SQLite-era) | mescladas (#9, #10); **substituídas** pelo schema final do José |
| `Banco-de-dados-completo` | José | schema final de 5 tabelas, índices, seeds 002–006 | base do banco v1.0 |
| PR #17 `refactor/banco-testes-seed` | Bruno | `run_tests.py`, seed 002 e testes SQL adaptados ao schema de 5 tabelas; regra do link por origem | mesclado na branch do José (30/10) |
| PR #16 US 5.1/5.2 | Wallyson | expiração e limpeza de eventos | mesclado na develop depois das correções da revisão |
| PR #18 migração | Bruno | backend e testes em PostgreSQL, models mapeados ao schema | mesclado em `refactor/banco-testes-seed` |
| PR #19 IESI-71 | Bruno | LIMIT/OFFSET na consulta de eventos | mesclado em `refactor/banco-testes-seed` |
| PR #20 IESI-70 | Bruno | `GET /events` paginado | mesclado em `refactor/banco-testes-seed` (06/11) |
| `fix(database)` índice no teste | Bruno | `001_schema_test.sql` passa a esperar o índice de sucesso de extração | aplicado; a suíte atual passa (ver P1) |
| IESI-60 | Bruno | minimização de dados dos e-mails (LGPD) — ver [`lgpd-minimizacao-dados.md`](../../reports/technical/lgpd-minimizacao-dados.md) | este PR |
| E6 — US 6.1/6.2 | Alex | favoritos anônimos por UUID, sem login de aluno | branch `feat/e6-favoritos-completo`; migração `006` |

**Estado em 07/11/2026 (histórico):** a `develop` termina no PR #16 e **ainda não tem** o banco do José nem a branch `refactor/banco-testes-seed` (que reúne #17–#20). Nenhum PR está aberto. A `Banco-de-dados-completo` do José tem 2 commits (seeds 003–006 e o índice renomeado) que a branch do Bruno não tem. A IESI-60 foi feita sobre a develop atual e não depende de nada disso. Quando o banco entrar, a ordem é: banco do José → `refactor/banco-testes-seed` → `fix(database)` do índice. Depois de cada merge, **apagar a branch** (combinado da Sprint 4).

**Atualização E6 (02/12/2026):** o favorito deixou de depender de `usuario`. O aluno é identificado por um UUID anônimo gerado no navegador e enviado no header `X-User-Id`; a tabela `favorito` passou a ter `id_aluno UUID`. A migração `006_migracao_favoritos_uuid.sql` converte bancos antigos e **descarta os favoritos ligados a `id_usuario`**, porque não existe UUID correspondente. Em banco novo, o `001_schema.sql` já cria o formato atual e a `006` é um no-op. Veja [`favoritos-anonimos.md`](../../reports/technical/favoritos-anonimos.md).

## 2. Schema final (`database/001_schema.sql`)

| Tabela | Chave | Observações |
|--------|-------|-------------|
| `usuario` | `id_usuario` | `senha_hash`, `nome_perfil`, `is_admin`, `dt_cadastro`; e-mail único |
| `extracao` | `id_extracao` | `message_id`, `thread_id`, `body_hash` (64), `input_text`, `prompt`, `json_output` (JSONB), `status` (`pending/success/failed`); índice único parcial `uk_sucesso_de_extracao` (1 sucesso por mensagem+thread) |
| `events` | `id_event` | FK `extraction_id` e `admin_id` (`ON DELETE SET NULL`, no máximo um dos dois), CHECKs de título/descrição/local, tipo, link, status (`active/inactive`), capacidade, fim completo e fim ≥ início; índices por data, tipo e título |
| `favorito` | (`id_aluno` UUID, `id_events`) | `id_aluno` é o UUID anônimo do navegador; **sem FK para usuário**. FK de `id_events` com `ON DELETE CASCADE` e índice `ix_favorito_aluno` |
| `email_associado` | (`id_extracao`, `id_evento`) | `ON DELETE CASCADE` nas duas FKs |

## 3. Nomes: banco × backend

O banco manda nos nomes; o backend **não mudou os atributos Python**: os models passam o nome real da coluna no 1º argumento de `mapped_column`.

| Atributo Python | Coluna no banco |
|-----------------|-----------------|
| `Event.id` | `events.id_event` |
| `Event.date` / `Event.time` | `int_event_date` / `int_event_time` |
| `Event.end_date` / `Event.end_time` | `end_event_date` / `end_event_time` |
| `Event.location` | `event_location` |
| `User.id`, `name`, `hashed_password`, `profile_name`, `created_at` | `usuario.id_usuario`, `nome`, `senha_hash`, `nome_perfil`, `dt_cadastro` |
| `Favorite.anonymous_id` / `Favorite.event_id` | `favorito.id_aluno` (UUID) / `favorito.id_events` (PK composta) |
| `ExtractionLog.event_id` | FK para `events.id_event` com `ON DELETE SET NULL` |

## 4. Decisões

| # | Questão | Decisão | Por quê |
|---|---------|---------|---------|
| D1 | Quem cria as tabelas | **O SQL é a fonte** de `usuario`, `extracao`, `events`, `favorito`, `email_associado`. O `create_all` só completa `extraction_logs`, que o SQL não tem | O schema tem CHECKs, índice parcial e identidades que o `create_all` não reproduz; regra de negócio no banco |
| D2 | Nomes das colunas ≠ nomes do backend | **Mapear nos models**, sem renomear o banco | Renomear quebraria o schema do José; mapear toca só os models e não muda repositórios, serviços nem rotas |
| D3 | `int_event_*` (provável typo de `init_`) | **Mantido** | Corrigir mudaria o arquivo do José sem combinar. O typo fica em 3 lugares: schema, seed e model |
| D4 | Link de inscrição obrigatório | `http(s)` obrigatório só para `origin = 'manual'`; outras origens aceitam `''` | US 2.1 exige link no cadastro manual; a US 4.1 só garante título, data, hora, local, tipo e descrição, e o parser grava `''` sem URL |
| D5 | Status `draft` (US 4.2) | **Descartado** | A US 4.4 trocou a curadoria por auto-publicação (`active`) e o código da develop já grava `active` |
| D6 | `extracao` (SQL) × `extraction_logs` (backend) | **Coexistem**; unificar é decisão em aberto. `extraction_logs.event_id` ganhou `ON DELETE SET NULL` | As US 4.3/4.4 dependem do log do backend; o `SET NULL` é necessário para apagar evento extraído de e-mail (PostgreSQL valida FK, o SQLite não) |
| D7 | `usuario` (SQL) × login | **Login usa `usuario`** com `is_admin = TRUE`; o model `User` também é usado por `events.admin_id`. A tabela `admins` foi removida | A refatoração US 1.1/1.2 confirmou que administrador é um usuário com `is_admin` |
| D8 | `favorito` | **PK composta** `(id_aluno, id_events)`, alinhada ao schema e ao model relacional | Um aluno pode favoritar cada evento uma única vez |
| D9 | Paginação (IESI-71/70) | `page` ≥ 1 (padrão 1), `page_size` 1–100 (padrão 20); resposta `{items, page, total_pages}`; `ORDER BY date, time, id`; página além do fim → 200 vazio | US 3.6 (20 por página) e US 3.1 (ordem cronológica); o `id` desempata |
| D10 | Front `eventService.js` | Uma linha: aceita lista ou `{items}` | A Home não quebra; paginação do front é a IESI-72 |
| D11 | Evento de vários dias expira no início ou no fim? | **No fim** (`COALESCE(end_date, date)`), granularidade de dia | US 5.1 fala em "data limite"; o schema tem `end_event_date`. **Já está na develop pelo PR #16**; só faltava mapear a coluna (ver 6) |
| D12 | `reference_date` no futuro em `POST /events/cleanup` | 422 | Com `2099-12-31` a rota apagava tudo. **Já corrigido no PR #16** |
| D13 | Fuso | `America/Recife` também nos testes | O CI em UTC falhava entre 21h e 24h. **Corrigido no PR #16** |
| D14 | Testes do backend | **Em PostgreSQL**: banco temporário `iesi_test_backend` com o `001_schema.sql` aplicado e tabelas limpas a cada teste | Testar em SQLite não exercitava CHECKs e FKs |
| D15 | Testes do banco | `python database/run_tests.py`: bancos temporários `iesi_test_*`, schema, seed e testes SQL | "npm test" do banco |
| D16 | Identidade do aluno nos favoritos (E6) | **UUID anônimo por navegador** no `localStorage`, enviado em `X-User-Id`; sem FK para `usuario` | US 6.1/6.2 não exigem login de aluno. UUID evita colisão sem criar conta. Favoritos antigos por `id_usuario` são descartados pela migração `006` |

## 5. Como rodar os testes

Pré-requisito: PostgreSQL 13+ ligado (padrão `postgresql://postgres:dev@localhost:5432/postgres`; outro servidor: variável `DATABASE_ADMIN_URL`).

```powershell
python database/run_tests.py          # schema + seeds + testes (SQL puro)
cd backend
pip install -r requirements-dev.txt
python -m pytest                      # backend em PostgreSQL
```

Para um banco **antigo**, com favoritos por `id_usuario`, faça backup antes de aplicar a migração do E6:

```bash
pg_dump "$DATABASE_URL" --format=custom --file=backup-antes-006.dump
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/006_migracao_favoritos_uuid.sql
```

A `006` detecta a coluna `id_usuario`, recria `favorito` no formato `(id_aluno UUID, id_events)` e descarta os favoritos antigos. Ela é idempotente: em banco novo, ou depois de já aplicada, não altera nada. Em banco novo, o `001_schema.sql` já cria o formato atual.

Validação atual da branch E6 (02/12/2026):

| Ambiente | Banco | Backend | Frontend |
|----------|-------|---------|----------|
| branch `feat/e6-favoritos-completo` | **106 verificações ok** | **333 passed** | **22 testes** (10 Node + 12 Vitest/RTL), lint e build OK |

A validação da migração `006` foi feita separadamente em clone com schema antigo: 4 favoritos antigos descartados, 5 usuários e 23 eventos preservados, backup/restore conferido, segunda aplicação sem efeito e seed de 8 favoritos preservado após reaplicar a `006`.

## 6. O que foi mexido em código de outras pessoas

Só o estritamente necessário, e nos pontos abaixo.

| Arquivo (dono) | Mudança | Por que foi necessário |
|----------------|---------|------------------------|
| `models/event.py` (Wallyson, IESI-32 e #16) | `end_date`/`end_time` passam a mapear `end_event_date`/`end_event_time` | O #16 declarou as colunas sem o nome real; em PostgreSQL falha o `INSERT` (36 testes quebravam) |
| `models/user.py` (Wallyson, #16: tabela `users`) | vale a versão da migração (`usuario`) | O schema do José chama a tabela `usuario`; é a regra D16 do comentário do PR #16 |
| `models/extraction_log.py` (Alex, US 4.1) | `ForeignKey(..., ondelete="SET NULL")` e, na IESI-60, só um comentário | Apagar evento extraído de e-mail dava 500 em PostgreSQL |
| `services/extracao_email/extraction_service.py` (Alex, US 4.1; US 4.2/4.4 de outros) | `_log`/`_short` aplicam a minimização (IESI-60) | É o único ponto que grava o log de extração |
| `requirements.txt` (vários) | `psycopg[binary]` junto de `google-genai` | O backend precisa do driver do PostgreSQL |
| `tests/conftest.py` (Alex, US 4.1) | reescrito para PostgreSQL | Testes passam a usar o schema oficial |
| `database/tests/*`, `database/run_tests.py`, `002_seed_eventos.sql` (Bruno, sobre o schema do José) | adaptados ao schema de 5 tabelas | Pedido do José antes do PR dele |
| `database/001_schema.sql` (José) | regra do link por origem (D4) | US 4.1 gravava `''` e o CHECK recusava; combinado com ele no PR #17 |

## 7. Pendências e mudanças estruturais que ficaram de fora

Combinado da Sprint 4: o que não entra agora fica documentado para o time avaliar no back-end.

| # | Pendência | Observação |
|---|-----------|-----------|
| P1 | ~~`database/run_tests.py` falha com o índice `uk_sucesso_de_extracao`~~ | Resolvido: a suíte atual termina com **106 verificações ok** |
| P2 | ~~Seeds 003–006 não passam pelo `run_tests.py`~~ | Resolvido para 003–005: `run_tests.py` aplica e repete usuários, extrações e favoritos. A migração `006` ainda não está automatizada (ver P10) |
| P3 | Índices de `events` (`ix_events_ativos_data`, `ix_events_event_type`, `ix_events_title_lower`) já existem no schema, mas não têm verificação no `run_tests.py` | Acrescentar testes em `pg_indexes`. O CHECK `ck_events_criador_unico` não está no schema atual; decidir se ainda é necessário |
| P4 | ~~`database/.DS_Store` versionado~~ | Resolvido: o arquivo não está mais versionado e o `frontend/.gitignore` já cobre `.DS_Store` |
| P5 | Unificar `extracao` com `extraction_logs` (D6) | Mudança estrutural; avaliar no back-end. A duplicidade `usuario` × `admins` foi resolvida na US 1.1/1.2 |
| P6 | ~~`pydantic` incompatível com `google-genai`~~ | Resolvido: `requirements.txt` usa `pydantic[email]>=2.12.5,<3.0.0` |
| P7 | Home solicita `getEvents({ pageSize: 100 })` e aceita `{items}` | Catálogos com mais de 100 eventos ainda precisam de paginação/infinite scroll no front (IESI-72) |
| P8 | ~~`Security.py` e `security.py` coexistem~~ | Resolvido: só existe `backend/app/core/security.py` |
| P9 | Mascarar também a descrição publicada do evento (LGPD) | Decisão L2 em [`lgpd-minimizacao-dados.md`](../../reports/technical/lgpd-minimizacao-dados.md) |
| P10 | Migração `006` não roda no `run_tests.py` | Ela foi validada manualmente em clone staging-like (schema antigo, backup/restore, duas aplicações, descarte dos favoritos antigos e cascata). Vale adicionar uma etapa automatizada quando o fluxo de migração estabilizar |
