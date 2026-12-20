DO $migration$
DECLARE
    session_table_oid oid;
    sid_attnum smallint;
    expire_attnum smallint;
    table_missing boolean;
    columns_match boolean;
    constraints_match boolean;
    indexes_match boolean;
BEGIN
    session_table_oid := to_regclass('public.user_sessions');
    table_missing := session_table_oid IS NULL;

    IF table_missing THEN
        CREATE TABLE public.user_sessions (
            sid text NOT NULL,
            sess json NOT NULL,
            expire timestamp(6) without time zone NOT NULL,
            CONSTRAINT session_pkey
                PRIMARY KEY (sid) NOT DEFERRABLE INITIALLY IMMEDIATE
        );

        CREATE INDEX "IDX_session_expire"
            ON public.user_sessions USING btree (expire);

        session_table_oid := 'public.user_sessions'::regclass;
    ELSE
        IF NOT EXISTS (
            SELECT 1
            FROM pg_class AS table_class
            JOIN pg_namespace AS table_schema
              ON table_schema.oid = table_class.relnamespace
            WHERE table_class.oid = session_table_oid
              AND table_schema.nspname = 'public'
              AND table_class.relname = 'user_sessions'
              AND table_class.relkind = 'r'
              AND table_class.relpersistence = 'p'
              AND NOT table_class.relispartition
              AND NOT table_class.relrowsecurity
              AND NOT table_class.relforcerowsecurity
              AND table_class.reloptions IS NULL
        ) THEN
            RAISE EXCEPTION
                'Existing public.user_sessions is not the expected permanent ordinary table; refusing migration.';
        END IF;

        SELECT attnum INTO sid_attnum
        FROM pg_attribute
        WHERE attrelid = session_table_oid
          AND attname = 'sid'
          AND attnum > 0
          AND NOT attisdropped;

        SELECT attnum INTO expire_attnum
        FROM pg_attribute
        WHERE attrelid = session_table_oid
          AND attname = 'expire'
          AND attnum > 0
          AND NOT attisdropped;

        SELECT
            COUNT(*) = 3
            AND COUNT(*) FILTER (
                WHERE attname = 'sid'
                  AND attnum = 1
                  AND atttypid = 'character varying'::regtype
                  AND atttypmod = -1
                  AND attnotnull
                  AND attidentity = ''
                  AND attgenerated = ''
                  AND attcollation = (
                      SELECT oid
                      FROM pg_collation
                      WHERE collname = 'default'
                        AND collnamespace = 'pg_catalog'::regnamespace
                  )
            ) = 1
            AND COUNT(*) FILTER (
                WHERE attname = 'sess'
                  AND attnum = 2
                  AND atttypid = 'json'::regtype
                  AND atttypmod = -1
                  AND attnotnull
                  AND attidentity = ''
                  AND attgenerated = ''
                  AND attcollation = 0
            ) = 1
            AND COUNT(*) FILTER (
                WHERE attname = 'expire'
                  AND attnum = 3
                  AND atttypid = 'timestamp without time zone'::regtype
                  AND atttypmod = 6
                  AND attnotnull
                  AND attidentity = ''
                  AND attgenerated = ''
                  AND attcollation = 0
            ) = 1
        INTO columns_match
        FROM pg_attribute
        WHERE attrelid = session_table_oid
          AND attnum > 0
          AND NOT attisdropped;

        IF NOT columns_match OR sid_attnum IS NULL OR expire_attnum IS NULL
           OR EXISTS (
               SELECT 1
               FROM pg_attrdef
               WHERE adrelid = session_table_oid
           )
           OR EXISTS (
               SELECT 1
               FROM pg_attribute
               WHERE attrelid = session_table_oid
                 AND attnum > 0
                 AND attisdropped
           )
           OR EXISTS (
               SELECT 1
               FROM pg_inherits
               WHERE inhrelid = session_table_oid
           )
           OR EXISTS (
               SELECT 1
               FROM pg_trigger
               WHERE tgrelid = session_table_oid
                 AND NOT tgisinternal
           )
           OR EXISTS (
               SELECT 1
               FROM pg_rewrite
               WHERE ev_class = session_table_oid
           )
           OR EXISTS (
               SELECT 1
               FROM pg_policy
               WHERE polrelid = session_table_oid
           ) THEN
            RAISE EXCEPTION
                'Existing public.user_sessions columns or table features do not match the expected structure; refusing migration.';
        END IF;

        SELECT
            COUNT(*) = 1
            AND COUNT(*) FILTER (
                WHERE conname = 'session_pkey'
                  AND contype = 'p'
                  AND conkey = ARRAY[sid_attnum]::smallint[]
                  AND NOT condeferrable
                  AND NOT condeferred
                  AND convalidated
                  AND conindid = (
                      SELECT index_data.indexrelid
                      FROM pg_index AS index_data
                      JOIN pg_class AS index_class
                        ON index_class.oid = index_data.indexrelid
                      WHERE index_data.indrelid = session_table_oid
                        AND index_class.relname = 'session_pkey'
                  )
            ) = 1
        INTO constraints_match
        FROM pg_constraint
        WHERE conrelid = session_table_oid;

        IF NOT constraints_match THEN
            RAISE EXCEPTION
                'Existing public.user_sessions constraints do not match the expected primary key; refusing migration.';
        END IF;

        SELECT
            COUNT(*) = 2
            AND COUNT(*) FILTER (
                WHERE index_class.relname = 'session_pkey'
                  AND index_data.indisprimary
                  AND index_data.indisunique
                  AND index_data.indisvalid
                  AND index_data.indisready
                  AND index_data.indnkeyatts = 1
                  AND index_data.indnatts = 1
                  AND index_data.indkey[0] = sid_attnum
                  AND index_data.indcollation[0] = (
                      SELECT attcollation
                      FROM pg_attribute
                      WHERE attrelid = session_table_oid
                        AND attnum = sid_attnum
                  )
                  AND index_data.indclass[0] = (
                      SELECT oid
                      FROM pg_opclass
                      WHERE opcname = 'varchar_ops'
                        AND opcmethod = access_method.oid
                  )
                  AND index_data.indoption[0] = 0
                  AND index_data.indpred IS NULL
                  AND index_data.indexprs IS NULL
                  AND access_method.amname = 'btree'
            ) = 1
            AND COUNT(*) FILTER (
                WHERE index_class.relname = 'IDX_session_expire'
                  AND NOT index_data.indisprimary
                  AND NOT index_data.indisunique
                  AND index_data.indisvalid
                  AND index_data.indisready
                  AND index_data.indnkeyatts = 1
                  AND index_data.indnatts = 1
                  AND index_data.indkey[0] = expire_attnum
                  AND index_data.indcollation[0] = 0
                  AND index_data.indclass[0] = (
                      SELECT oid
                      FROM pg_opclass
                      WHERE opcname = 'timestamp_ops'
                        AND opcmethod = access_method.oid
                  )
                  AND index_data.indoption[0] = 0
                  AND index_data.indpred IS NULL
                  AND index_data.indexprs IS NULL
                  AND access_method.amname = 'btree'
            ) = 1
        INTO indexes_match
        FROM pg_index AS index_data
        JOIN pg_class AS index_class
          ON index_class.oid = index_data.indexrelid
        JOIN pg_am AS access_method
          ON access_method.oid = index_class.relam
        WHERE index_data.indrelid = session_table_oid;

        IF NOT indexes_match THEN
            RAISE EXCEPTION
                'Existing public.user_sessions indexes do not match the expected primary key and expiry index; refusing migration.';
        END IF;

        ALTER TABLE public.user_sessions
            ALTER COLUMN sid TYPE text USING sid::text;
    END IF;

    SELECT attnum INTO sid_attnum
    FROM pg_attribute
    WHERE attrelid = session_table_oid
      AND attname = 'sid'
      AND attnum > 0
      AND NOT attisdropped;

    SELECT attnum INTO expire_attnum
    FROM pg_attribute
    WHERE attrelid = session_table_oid
      AND attname = 'expire'
      AND attnum > 0
      AND NOT attisdropped;

    SELECT
        COUNT(*) = 3
        AND COUNT(*) FILTER (
            WHERE attname = 'sid'
              AND attnum = 1
              AND atttypid = 'text'::regtype
              AND atttypmod = -1
              AND attnotnull
              AND attidentity = ''
              AND attgenerated = ''
              AND attcollation = (
                  SELECT oid
                  FROM pg_collation
                  WHERE collname = 'default'
                    AND collnamespace = 'pg_catalog'::regnamespace
              )
        ) = 1
        AND COUNT(*) FILTER (
            WHERE attname = 'sess'
              AND attnum = 2
              AND atttypid = 'json'::regtype
              AND atttypmod = -1
              AND attnotnull
              AND attidentity = ''
              AND attgenerated = ''
              AND attcollation = 0
        ) = 1
        AND COUNT(*) FILTER (
            WHERE attname = 'expire'
              AND attnum = 3
              AND atttypid = 'timestamp without time zone'::regtype
              AND atttypmod = 6
              AND attnotnull
              AND attidentity = ''
              AND attgenerated = ''
              AND attcollation = 0
        ) = 1
    INTO columns_match
    FROM pg_attribute
    WHERE attrelid = session_table_oid
      AND attnum > 0
      AND NOT attisdropped;

    IF NOT columns_match OR sid_attnum IS NULL OR expire_attnum IS NULL
       OR EXISTS (
           SELECT 1
           FROM pg_attrdef
           WHERE adrelid = session_table_oid
       )
       OR EXISTS (
           SELECT 1
           FROM pg_attribute
           WHERE attrelid = session_table_oid
             AND attnum > 0
             AND attisdropped
       )
       OR EXISTS (
           SELECT 1
           FROM pg_inherits
           WHERE inhrelid = session_table_oid
       )
       OR EXISTS (
           SELECT 1
           FROM pg_trigger
           WHERE tgrelid = session_table_oid
             AND NOT tgisinternal
       )
       OR EXISTS (
           SELECT 1
           FROM pg_rewrite
           WHERE ev_class = session_table_oid
       )
       OR EXISTS (
           SELECT 1
           FROM pg_policy
           WHERE polrelid = session_table_oid
       ) THEN
        RAISE EXCEPTION
            'Final public.user_sessions columns or table features do not match the expected structure.';
    END IF;

    SELECT
        COUNT(*) = 1
        AND COUNT(*) FILTER (
            WHERE conname = 'session_pkey'
              AND contype = 'p'
              AND conkey = ARRAY[sid_attnum]::smallint[]
              AND NOT condeferrable
              AND NOT condeferred
              AND convalidated
              AND conindid = (
                  SELECT index_data.indexrelid
                  FROM pg_index AS index_data
                  JOIN pg_class AS index_class
                    ON index_class.oid = index_data.indexrelid
                  WHERE index_data.indrelid = session_table_oid
                    AND index_class.relname = 'session_pkey'
              )
        ) = 1
    INTO constraints_match
    FROM pg_constraint
    WHERE conrelid = session_table_oid;

    IF NOT constraints_match THEN
        RAISE EXCEPTION
            'Final public.user_sessions primary key does not match the expected structure.';
    END IF;

    SELECT
        COUNT(*) = 2
        AND COUNT(*) FILTER (
            WHERE index_class.relname = 'session_pkey'
              AND index_data.indisprimary
              AND index_data.indisunique
              AND index_data.indisvalid
              AND index_data.indisready
              AND index_data.indnkeyatts = 1
              AND index_data.indnatts = 1
              AND index_data.indkey[0] = sid_attnum
              AND index_data.indcollation[0] = (
                  SELECT attcollation
                  FROM pg_attribute
                  WHERE attrelid = session_table_oid
                    AND attnum = sid_attnum
              )
              AND index_data.indclass[0] = (
                  SELECT oid
                  FROM pg_opclass
                  WHERE opcname = 'text_ops'
                    AND opcmethod = access_method.oid
              )
              AND index_data.indoption[0] = 0
              AND index_data.indpred IS NULL
              AND index_data.indexprs IS NULL
              AND access_method.amname = 'btree'
        ) = 1
        AND COUNT(*) FILTER (
            WHERE index_class.relname = 'IDX_session_expire'
              AND NOT index_data.indisprimary
              AND NOT index_data.indisunique
              AND index_data.indisvalid
              AND index_data.indisready
              AND index_data.indnkeyatts = 1
              AND index_data.indnatts = 1
              AND index_data.indkey[0] = expire_attnum
              AND index_data.indcollation[0] = 0
              AND index_data.indclass[0] = (
                  SELECT oid
                  FROM pg_opclass
                  WHERE opcname = 'timestamp_ops'
                    AND opcmethod = access_method.oid
              )
              AND index_data.indoption[0] = 0
              AND index_data.indpred IS NULL
              AND index_data.indexprs IS NULL
              AND access_method.amname = 'btree'
        ) = 1
    INTO indexes_match
    FROM pg_index AS index_data
    JOIN pg_class AS index_class
      ON index_class.oid = index_data.indexrelid
    JOIN pg_am AS access_method
      ON access_method.oid = index_class.relam
    WHERE index_data.indrelid = session_table_oid;

    IF NOT indexes_match THEN
        RAISE EXCEPTION
            'Final public.user_sessions indexes do not match the expected primary key and expiry index.';
    END IF;
END;
$migration$;
