-- =====================================================================
-- Massa de dados fictícia (8 favoritos anônimos)
-- USO APENAS EM DESENVOLVIMENTO: não rodar em banco com favoritos reais.
-- Pré-requisitos (PostgreSQL), nesta ordem:
--   database/001_schema.sql, 002_seed_eventos.sql e 004_seed_extracoes.sql
-- Execução: psql -U <usuario> -d <banco> -v ON_ERROR_STOP=1 -f database/005_seed_favoritos.sql
--
-- Os vínculos são resolvidos pelo título do evento, porque os ids são gerados
-- automaticamente (GENERATED ALWAYS AS IDENTITY). O identificador do aluno é
-- um UUID anônimo fixo, equivalente ao que o navegador gera no E6.
-- Se o evento não existir, a linha é ignorada em silêncio: confira com
-- SELECT count(*) FROM favorito; (esperado: 8).
-- Pode rodar mais de uma vez: um favorito que já existe não é inserido de novo.
-- Para recomeçar do zero: TRUNCATE favorito;
--
-- Casos úteis para testar as telas:
--   * aluno com 3 favoritos, alunos com 2 e com 1; um aluno sem favoritos
--   * evento favoritado por mais de um aluno (Hackathon de Saúde Digital)
--   * favorito em evento que acontece hoje (Palestra de Abertura do Semestre)
--   * favorito em evento criado por extração de e-mail
-- =====================================================================

INSERT INTO favorito (id_aluno, id_events)
SELECT v.id_aluno::uuid, e.id_event
FROM (VALUES
    ('11111111-1111-4111-8111-111111111111', 'Workshop de Git e GitHub para Iniciantes'),
    ('11111111-1111-4111-8111-111111111111', 'Python para Análise de Dados'),
    ('11111111-1111-4111-8111-111111111111', 'Hackathon de Saúde Digital'),
    ('22222222-2222-4222-8222-222222222222', 'Hackathon de Saúde Digital'),
    ('22222222-2222-4222-8222-222222222222', 'Minicurso de SQL para Análise de Dados'),
    ('33333333-3333-4333-8333-333333333333', 'Palestra de Abertura do Semestre'),
    ('33333333-3333-4333-8333-333333333333', 'Oficina de Prompt Engineering com Gemini'),
    ('44444444-4444-4444-8444-444444444444', 'Hackathon de Sustentabilidade')
) AS v (id_aluno, titulo)
JOIN events e ON e.title = v.titulo
WHERE NOT EXISTS (
    SELECT 1 FROM favorito f
    WHERE f.id_aluno = v.id_aluno::uuid AND f.id_events = e.id_event
);
