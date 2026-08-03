# Estratégia de Ambientes — Vercel e Supabase

| Finalidade | Branch | Vercel | Supabase |
|---|---|---|---|
| Desenvolvimento integrado | `Dev` | `farias-agua-dev` | `farias-agua-dev` |
| Produção | `main` | `farias-agua` | `farias-agua` |

## Isolamento

Projetos, URLs, chaves, bancos, storage, autenticação e integrações são separados.
Credenciais ficam na plataforma, com escopo mínimo, e nunca no repositório.
Dados reais não são copiados para desenvolvimento sem anonimização e autorização.

## Deploy

Push em `Dev` publica desenvolvimento; promoção aprovada para `main` publica
produção. Preview de PR pode usar variáveis e dados descartáveis, nunca o banco
produtivo. Confirmar que domínios e aliases não apontam ao projeto errado.

## Banco

Toda alteração nasce como migração versionada, é aplicada/testada em dev, tem
compatibilidade avaliada e só então segue para produção. Migrações destrutivas
usam expand/contract, backup verificado e plano de retorno. Seeds são separados
por ambiente e idempotentes.

## Variáveis mínimas

`APP_ENV`, URL pública, URL/chaves do Supabase e observabilidade devem ser
configuradas por ambiente. Chave de serviço nunca é exposta ao navegador.
