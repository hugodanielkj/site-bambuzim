# 0006: Painel com senha única e cookie assinado

**Status:** Aceita · 27/11/2026

## Contexto

Há uma única administradora (V). Um sistema de usuários completo seria custo sem benefício.

## Decisão

- Senha em `ADMIN_PASSWORD` e sessão em cookie `httpOnly`, `sameSite=lax` (e `secure` em produção), assinado com HMAC-SHA256 (`SESSION_SECRET`), válido por 30 dias.
- `requireAdmin()` no layout do painel **e** no início de cada Server Action (defesa em profundidade: actions podem ser chamadas diretamente).
- Limite de 5 tentativas de login por minuto.

## Consequências

- ✅ Simples e seguro o suficiente para o caso.
- ⚠️ Trocar a senha = editar o `.env` e reiniciar. Trocar o `SESSION_SECRET` desloga todo mundo.
- ⚠️ Se surgir uma segunda pessoa no painel, criar tabela de usuários (novo ADR).
