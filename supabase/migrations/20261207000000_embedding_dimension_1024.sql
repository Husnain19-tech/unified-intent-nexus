-- Embeddings move from a 3072-dimension gateway model to Voyage voyage-4 at 1024 dimensions
-- (Voyage supports 256/512/1024/2048 only). knowledge_chunks is derived data that the
-- "reindex" action rebuilds from sources and commitments, so it is cleared before the type change.

drop index if exists public.knowledge_chunks_embedding_idx;

truncate table public.knowledge_chunks;

alter table public.knowledge_chunks alter column embedding type vector(1024);

create index if not exists knowledge_chunks_embedding_idx
  on public.knowledge_chunks using hnsw ((embedding::halfvec(1024)) halfvec_cosine_ops);

create or replace function public.match_knowledge_chunks(
  v_org uuid,
  query_embedding vector(1024),
  match_count int default 8,
  v_kind text default 'source'
)
returns table (
  id uuid,
  source_id uuid,
  commitment_id uuid,
  heading text,
  content text,
  similarity float
)
language sql
stable
set search_path = public
as $$
  select k.id, k.source_id, k.commitment_id, k.heading, k.content,
         1 - (k.embedding::halfvec(1024) <=> query_embedding::halfvec(1024)) as similarity
  from public.knowledge_chunks k
  where k.org_id = v_org and k.kind = v_kind
  order by k.embedding::halfvec(1024) <=> query_embedding::halfvec(1024)
  limit match_count;
$$;

revoke all on function public.match_knowledge_chunks(uuid, vector, int, text) from public, anon;
grant execute on function public.match_knowledge_chunks(uuid, vector, int, text) to authenticated, service_role;
