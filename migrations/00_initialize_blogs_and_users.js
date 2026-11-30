const statements = [
  `CREATE TABLE IF NOT EXISTS public.users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS id SERIAL',
  'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS username VARCHAR(255)',
  'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS name VARCHAR(255)',
  'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP',
  'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP',
  `UPDATE public.users
    SET username = 'legacy-' || id || '@example.invalid'
    WHERE username IS NULL OR username = ''`,
  `UPDATE public.users
    SET name = 'Unknown user'
    WHERE name IS NULL`,
  'ALTER TABLE public.users ALTER COLUMN id SET NOT NULL',
  'ALTER TABLE public.users ALTER COLUMN username SET NOT NULL',
  'ALTER TABLE public.users ALTER COLUMN name SET NOT NULL',
  `DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conrelid = 'public.users'::regclass
        AND contype = 'p'
    ) THEN
      ALTER TABLE public.users ADD CONSTRAINT users_pkey PRIMARY KEY (id);
    END IF;
    IF NOT EXISTS (
      SELECT 1
      FROM pg_index i
      JOIN pg_attribute a
        ON a.attrelid = i.indrelid
       AND a.attnum = i.indkey[0]
      WHERE i.indrelid = 'public.users'::regclass
        AND i.indisunique
        AND i.indnatts = 1
        AND a.attname = 'username'
    ) THEN
      ALTER TABLE public.users ADD CONSTRAINT users_username_key UNIQUE (username);
    END IF;
  END;
  $$`,
  `CREATE TABLE IF NOT EXISTS public.blogs (
    id SERIAL PRIMARY KEY,
    author TEXT,
    url TEXT NOT NULL,
    title TEXT NOT NULL,
    likes INTEGER DEFAULT 0,
    user_id INTEGER REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL
  )`,
  'ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS id SERIAL',
  'ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS author TEXT',
  "ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS url TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT ''",
  'ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS likes INTEGER DEFAULT 0',
  'ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS user_id INTEGER',
  'ALTER TABLE public.blogs ALTER COLUMN id SET NOT NULL',
  'ALTER TABLE public.blogs ALTER COLUMN url SET NOT NULL',
  'ALTER TABLE public.blogs ALTER COLUMN title SET NOT NULL',
  'ALTER TABLE public.blogs ALTER COLUMN url DROP DEFAULT',
  'ALTER TABLE public.blogs ALTER COLUMN title DROP DEFAULT',
  'ALTER TABLE public.blogs ALTER COLUMN likes SET DEFAULT 0',
  `DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conrelid = 'public.blogs'::regclass
        AND contype = 'p'
    ) THEN
      ALTER TABLE public.blogs ADD CONSTRAINT blogs_pkey PRIMARY KEY (id);
    END IF;
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_attribute blog_column
        ON blog_column.attrelid = c.conrelid
       AND blog_column.attname = 'user_id'
      JOIN pg_attribute user_column
        ON user_column.attrelid = c.confrelid
       AND user_column.attname = 'id'
      WHERE c.conrelid = 'public.blogs'::regclass
        AND c.contype = 'f'
        AND c.confrelid = 'public.users'::regclass
        AND c.conkey = ARRAY[blog_column.attnum]::smallint[]
        AND c.confkey = ARRAY[user_column.attnum]::smallint[]
    ) THEN
      ALTER TABLE public.blogs
        ADD CONSTRAINT blogs_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL;
    END IF;
  END;
  $$`,
]

const up = async ({ context: queryInterface }) => {
  const transaction = await queryInterface.sequelize.transaction()

  try {
    for (const statement of statements) {
      await queryInterface.sequelize.query(statement, { transaction })
    }

    await transaction.commit()
  } catch (error) {
    await transaction.rollback()
    throw error
  }
}

module.exports = { up }
