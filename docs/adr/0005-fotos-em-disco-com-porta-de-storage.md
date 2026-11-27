# 0005: Fotos em disco local, atrás de uma porta de storage

**Status:** Aceita · 27/11/2026

## Contexto

O app roda localmente. As fotos são o conteúdo mais importante e chegam do celular da V,
no exterior, por dados móveis.

## Decisão

- **Compressão no celular** antes do envio (≤2000px, JPEG 85%).
- **Processamento no servidor** com sharp: rotação EXIF, remoção de metadados/GPS e duas variantes WebP (1600px e 640px).
- Gravação em `STORAGE_DIR` (padrão `./storage`, fora do git) via interface `FileStorage`.
- Rota `/media/...` com cache `immutable` (chaves com UUID).

## Consequências

- ✅ Envio rápido mesmo com sinal fraco, páginas leves e privacidade preservada.
- ✅ Migrar para S3/R2/Supabase Storage é implementar `FileStorage`.
- ⚠️ **Backup:** as fotos vivem só nesta máquina. Copie `storage/` junto com o backup do banco.
