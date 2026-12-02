# Favoritos anônimos por UUID (US 6.1/6.2 — E6)

Este documento registra a decisão, o contrato e a validação dos favoritos sem login
de aluno. O README fica como porta de entrada do projeto; aqui ficam os detalhes de
implementação e operação.

## 1. Decisão

- O aluno é identificado por um **UUID anônimo** gerado no navegador e salvo em
  `localStorage` na chave `anonymous_user_id`.
- O UUID é enviado no header `X-User-Id` nas rotas de favoritos.
- O backend valida o formato UUID; valor ausente ou inválido retorna `422`.
- Não existe FK de `favorito` para `usuario`. O favorito pertence ao navegador, não a
  uma conta.
- Favoritos não sincronizam entre navegadores/dispositivos. Limpar o `localStorage`
  ou usar outro navegador cria outra identidade e perde o acesso aos favoritos antigos.

O UUID é um identificador **pseudônimo**. Apesar de não conter e-mail, nome ou login,
deve ser tratado como dado pessoal por precaução: ele permite associar os eventos
favoritados a um navegador. O sistema não usa o UUID para rastreamento fora do
recurso de favoritos.

## 2. Contrato da API

Todas as rotas exigem o header `X-User-Id: <uuid>`.

| Método | Rota | Resposta | Observação |
|--------|------|----------|------------|
| `GET` | `/events/favorites` | lista de eventos ativos e não expirados, em ordem cronológica | lista vazia é `[]` |
| `POST` | `/events/{id}/favorite` | `{"event_id": 1, "is_favorited": true}` | idempotente; evento inexistente retorna `404` |
| `DELETE` | `/events/{id}/favorite` | `{"event_id": 1, "is_favorited": false}` | idempotente |

Exemplo:

```bash
UUID=11111111-1111-4111-8111-111111111111

curl -X POST "http://localhost:8000/events/1/favorite" \
  -H "X-User-Id: $UUID"

curl "http://localhost:8000/events/favorites" \
  -H "X-User-Id: $UUID"
```

## 3. Banco de dados

O schema atual (`database/001_schema.sql`) define:

```sql
CREATE TABLE favorito (
    id_aluno   UUID    NOT NULL,
    id_events  INTEGER NOT NULL,
    CONSTRAINT pk_favorito PRIMARY KEY (id_aluno, id_events),
    CONSTRAINT fk_favorito_evento
        FOREIGN KEY (id_events) REFERENCES events(id_event) ON DELETE CASCADE
);
CREATE INDEX ix_favorito_aluno ON favorito (id_aluno);
```

No backend, `Favorite.anonymous_id` mapeia `id_aluno` e `Favorite.event_id` mapeia
`id_events`.

## 4. Migração `006`

Arquivo: `database/006_migracao_favoritos_uuid.sql`.

O formato antigo era `favorito(id_usuario INTEGER, id_events INTEGER)`, com FK para
`usuario`. Como não é possível derivar o UUID do navegador a partir do usuário
cadastrado, a migração **descarta os favoritos antigos**. Ela é idempotente:

- se a coluna `id_usuario` existir, remove a tabela e recria no formato novo;
- se o banco já estiver no formato novo, não altera nada.

Em banco novo, o `001_schema.sql` já cria o formato atual; a `006` vira no-op. Em banco
antigo com dados reais, faça backup antes:

```bash
pg_dump "$DATABASE_URL" --format=custom --file=backup-antes-006.dump
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/006_migracao_favoritos_uuid.sql
```

### Validação realizada

Em clone staging-like com schema antigo, 5 usuários, 23 eventos e 4 favoritos antigos:

- 4 favoritos antigos descartados;
- 5 usuários e 23 eventos preservados;
- backup/restore conferido (4 favoritos restaurados no banco de backup);
- segunda aplicação da `006` sem erro e sem efeito;
- seed `005_seed_favoritos.sql` inseriu 8 favoritos;
- reaplicação da `006` depois do seed preservou os 8 favoritos;
- exclusão de evento removeu o favorito em cascata.

## 5. Frontend

- `frontend/src/services/anonymousUser.js`: gera/reaproveita o UUID e substitui valor
  antigo que não seja UUID.
- `frontend/src/services/eventsApi.js`: envia `X-User-Id` nas chamadas de favorito.
- `frontend/src/contexts/FavoritesContext.jsx`: carrega a lista, faz toggle otimista,
  desfaz em caso de erro e expõe `reload`.
- `frontend/src/components/events/FavoriteButton.jsx`: botão com `aria-pressed`,
  rótulo acessível e região `aria-live` para erro.
- `frontend/src/pages/FavoritesPage.jsx`: lista em ordem cronológica, estado vazio
  exato (`Você ainda não tem eventos favoritos`) e erro com botão “Tentar novamente”.

## 6. Testes e aceite

```bash
# frontend: testes de serviço + Vitest/RTL, lint e build
cd frontend
npm test
npm run lint
npm run build

# backend
cd ..
pytest backend

# banco
python database/run_tests.py
```

Resultado da validação do E6 em 02/12/2026:

- frontend: **22 testes** (10 Node + 12 Vitest/RTL), lint e build OK;
- backend: **333 passed**;
- banco: **106 verificações ok**;
- aceite E2E em Chrome headless: favoritar, recarregar, manter favoritos, ordenar por
  data, isolar UUIDs diferentes, remover, exibir o vazio exato, layout mobile em 375px
  sem overflow horizontal e nenhum erro de console;
- `npm audit`: **0 vulnerabilidades** após atualizar `cross-spawn` e
  `react-router-dom`.

## 7. Limitações e próximos passos

- Não há sincronização entre dispositivos nem recuperação após limpar o navegador.
- Não há login de aluno; se isso entrar no escopo, será necessário vincular o UUID a
  uma conta ou migrar os favoritos.
- A `006` ainda não está automatizada no `database/run_tests.py`; a validação atual é
  manual em clone staging-like.
- O header `X-User-Id` não é autenticação: qualquer cliente pode escolher um UUID.
  Isso é aceitável para favoritos públicos sem dados sensíveis, mas não deve ser usado
  como autorização para dados privados.
