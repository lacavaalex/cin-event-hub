-- =====================================================================
-- Migração: favoritos anônimos por UUID (US 6.1/6.2)
--
-- A tabela favorito antiga ligava o favorito a um usuário cadastrado
-- (id_usuario INTEGER). A partir do E6 o aluno é identificado por um UUID
-- anônimo gerado no navegador (header X-User-Id), sem login.
--
-- Como os favoritos antigos não têm um UUID correspondente, eles são
-- descartados. A migração é segura para rodar mais de uma vez e também em um
-- banco novo (onde o 001_schema.sql já criou a tabela no formato atual).
-- =====================================================================

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'favorito'
          AND column_name = 'id_usuario'
    ) THEN
        DROP TABLE favorito;

        CREATE TABLE favorito (
            id_aluno    UUID        NOT NULL,
            id_events   INTEGER     NOT NULL,

            CONSTRAINT pk_favorito PRIMARY KEY (id_aluno, id_events),
            CONSTRAINT fk_favorito_evento
                FOREIGN KEY (id_events) REFERENCES events(id_event) ON DELETE CASCADE
        );

        CREATE INDEX ix_favorito_aluno ON favorito (id_aluno);
    END IF;
END $$;
