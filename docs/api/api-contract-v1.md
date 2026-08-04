# Contrato Inicial da API v1

**Status:** Contrato inicial do MVP

**Base:** `/api/v1`

## Padrões

JSON, autenticação Bearer, `X-Correlation-Id` e `Idempotency-Key` obrigatória em
comandos críticos. Coleções usam `page`, `pageSize`, `sort` e filtros explícitos.
Mudanças de estado usam `POST /recurso/{id}/comando`.

## Resposta e erro

```json
{"data": {}, "meta": {"correlationId": "uuid", "timestamp": "ISO-8601"}}
```

```json
{"error":{"code":"INSUFFICIENT_STOCK","message":"Estoque insuficiente.","details":{},"fieldErrors":[],"correlationId":"uuid","timestamp":"ISO-8601"}}
```

HTTP: 200/201/204 para sucesso; 400 validação estrutural; 401 autenticação;
403 autorização; 404 ausente; 409 conflito/concorrência; 422 regra; 429 limite;
500 erro interno; 503 indisponibilidade.

## Recursos do MVP

`auth`, `users`, `roles`, `permissions`, `companies`, `business-units`, `bases`,
`employees`, `customers`, `suppliers`, `products`, `container-types`, `vehicles`,
`stock-locations`, `stock-balances`, `stock-movements`, `purchases`,
`vehicle-loads`, `journeys`, `orders`, `deliveries`, `spot-sales`, `payments`,
`journey-closings`, `occurrences`, `dashboard`, `audit-events`, `parameters`.

## Comandos principais

```text
POST /auth/login
POST /auth/refresh
POST /vehicle-loads/{id}/confirm
POST /journeys/{id}/start
POST /journeys/{id}/begin-return
POST /deliveries/{id}/complete
POST /stock-movements/{id}/reverse
POST /journey-closings/{id}/approve
```

## Códigos estáveis

`INVALID_CREDENTIALS`, `USER_INACTIVE`, `UNAUTHORIZED_OPERATION`,
`RESOURCE_NOT_FOUND`, `INSUFFICIENT_STOCK`, `NEGATIVE_STOCK_NOT_ALLOWED`,
`CONCURRENT_STOCK_MODIFICATION`, `VEHICLE_NOT_AVAILABLE`,
`DRIVER_ALREADY_IN_JOURNEY`, `JOURNEY_INVALID_STATE`, `ORDER_NOT_ASSIGNABLE`,
`DELIVERY_INVALID_QUANTITY`, `PAYMENT_REQUIRED`, `CLOSING_NOT_ALLOWED`,
`IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_KEY_CONFLICT`, `VALIDATION_ERROR`.

OpenAPI será a especificação executável; este documento governa decisões até
sua criação. Mudança incompatível exige `/api/v2` e plano de migração.
