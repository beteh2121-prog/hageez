-- Deterministic, machine-comparable catalog snapshot for the SEO workspace.
-- Runs only after seo_workspace_clean_replay.sql in the ephemeral CI database.
-- The JSON deliberately excludes OIDs, timestamps and other environment-specific values.
\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
\o /tmp/seo-schema-catalog.json

select jsonb_pretty(jsonb_build_object(
  'format_version', 1,
  'scope', 'public.seo_* workspace objects plus database extension inventory',
  'tables', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', c.relname,
      'rls_enabled', c.relrowsecurity,
      'rls_forced', c.relforcerowsecurity,
      'columns', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'ordinal', a.attnum,
          'name', a.attname,
          'type', format_type(a.atttypid, a.atttypmod),
          'nullable', not a.attnotnull,
          'default', pg_get_expr(d.adbin, d.adrelid)
        ) order by a.attnum), '[]'::jsonb)
        from pg_attribute a
        left join pg_attrdef d
          on d.adrelid = a.attrelid and d.adnum = a.attnum
        where a.attrelid = c.oid
          and a.attnum > 0
          and not a.attisdropped
      )
    ) order by c.relname)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and c.relname like 'seo\_%' escape '\'
  ), '[]'::jsonb),
  'constraints', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', t.relname,
      'name', con.conname,
      'type', con.contype,
      'definition', pg_get_constraintdef(con.oid, true),
      'validated', con.convalidated,
      'deferrable', con.condeferrable,
      'initially_deferred', con.condeferred
    ) order by t.relname, con.conname)
    from pg_constraint con
    join pg_class t on t.oid = con.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname like 'seo\_%' escape '\'
  ), '[]'::jsonb),
  'indexes', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', tablename,
      'name', indexname,
      'definition', indexdef
    ) order by tablename, indexname)
    from pg_indexes
    where schemaname = 'public'
      and tablename like 'seo\_%' escape '\'
  ), '[]'::jsonb),
  'policies', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', tablename,
      'name', policyname,
      'permissive', permissive,
      'roles', to_jsonb(roles),
      'command', cmd,
      'using', qual,
      'with_check', with_check
    ) order by tablename, policyname)
    from pg_policies
    where schemaname = 'public'
      and tablename like 'seo\_%' escape '\'
  ), '[]'::jsonb),
  'table_grants', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', table_name,
      'grantee', grantee,
      'privilege', privilege_type,
      'grantable', is_grantable
    ) order by table_name, grantee, privilege_type)
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name like 'seo\_%' escape '\'
  ), '[]'::jsonb),
  'column_grants', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', table_name,
      'column', column_name,
      'grantee', grantee,
      'privilege', privilege_type,
      'grantable', is_grantable
    ) order by table_name, column_name, grantee, privilege_type)
    from information_schema.role_column_grants
    where table_schema = 'public'
      and table_name like 'seo\_%' escape '\'
  ), '[]'::jsonb),
  'functions', coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'owner', pg_get_userbyid(p.proowner),
      'language', l.lanname,
      'security_definer', p.prosecdef,
      'configuration', coalesce(to_jsonb(p.proconfig), '[]'::jsonb),
      'definition', pg_get_functiondef(p.oid),
      'acl', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'grantee', case when x.grantee = 0 then 'PUBLIC'
                          else pg_get_userbyid(x.grantee) end,
          'grantor', pg_get_userbyid(x.grantor),
          'privilege', x.privilege_type,
          'grantable', x.is_grantable
        ) order by x.grantee, x.privilege_type, x.grantor), '[]'::jsonb)
        from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
      )
    ) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_language l on l.oid = p.prolang
    where n.nspname = 'public'
      and p.proname in (
        'seo_research_set_audit_fields',
        'set_seo_research_candidate_audit_fields',
        'seo_prewrite_decisions_guard'
      )
  ), '[]'::jsonb),
  'triggers', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', c.relname,
      'name', t.tgname,
      'enabled', t.tgenabled,
      'definition', pg_get_triggerdef(t.oid, true),
      'function', p.proname,
      'function_arguments', pg_get_function_identity_arguments(p.oid)
    ) order by c.relname, t.tgname)
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
    where n.nspname = 'public'
      and c.relname like 'seo\_%' escape '\'
      and not t.tgisinternal
  ), '[]'::jsonb),
  'views', coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', viewname,
      'definition', definition
    ) order by viewname)
    from pg_views
    where schemaname = 'public'
  ), '[]'::jsonb),
  'extensions', coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', e.extname,
      'version', e.extversion,
      'schema', n.nspname
    ) order by e.extname)
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
  ), '[]'::jsonb),
  'extension_dependencies', coalesce((
    select jsonb_agg(jsonb_build_object(
      'extension', e.extname,
      'object_type', case d.classid
        when 'pg_class'::regclass then 'relation'
        when 'pg_proc'::regclass then 'function'
        when 'pg_type'::regclass then 'type'
        else d.classid::regclass::text
      end,
      'object_name', case d.classid
        when 'pg_class'::regclass then (
          select c.relname from pg_class c where c.oid = d.objid
        )
        when 'pg_proc'::regclass then (
          select p.proname from pg_proc p where p.oid = d.objid
        )
        when 'pg_type'::regclass then (
          select t.typname from pg_type t where t.oid = d.objid
        )
        else d.objid::text
      end
    ) order by e.extname, d.classid::regclass::text, d.objid)
    from pg_depend d
    join pg_extension e
      on d.refclassid = 'pg_extension'::regclass
     and d.refobjid = e.oid
     and d.deptype = 'e'
  ), '[]'::jsonb)
));

\o
\echo 'SEO schema catalog snapshot written to /tmp/seo-schema-catalog.json.'
