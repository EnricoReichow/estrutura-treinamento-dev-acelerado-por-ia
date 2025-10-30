dre-core — Especificação e Regras (spec-only)

Estado atual: fase de especificação. Não há código de implementação nesta pasta. Os artefatos a seguir descrevem contrato, regras e critérios para posterior desenvolvimento.

Contrato (I/O previsto):
- Entrada: `dre.json` com `{ schemaVersion, periodo, moeda, totais, porConta[] }`.
- Saída: `dre_core.json` com `{ periodo, moeda, totais (recalculados), porConta (normalizados), margem {bruta, liquida}, meta {schemaVersion, processedAt, rounding, normalization} }`.

Regras principais:
- Validação de esquema com erros 400 (`VALIDATION_ERROR`) e `details[]` com `path`, `error`, `expected`, `got`.
- Normalização monetária: aceita formatos BR/US (ex.: "R$ 1.234,56", "1.234,56", "1,234.56", "1234.56", "-500"). Arredondamento half-up (2 casas).
- Recalcular totais a partir de `porConta[]` por `grupo` (receita, deducao, custo, despesa, imposto, outras), com convenção positiva em `totais` para deduções/custos/despesas/impostos.
- Margens: `margemBruta = lucroBruto / receitaLiquida`; `margemLiquida = resultadoLiquido / receitaLiquida` (percentuais com 2 casas).

Schema & Validação
- Schema v1 versionado em `src/schema/v1/dre-core.schema.json` (exposto via `src/schema/index.js`).
- Validador estrutural inicial em `src/validator.js`, com testes em `tests/schema.spec.js`.
- Função `validatePayload` retorna `{ ok: true, value }` para payloads válidos ou `{ ok: false, error }` com `statusCode 400` e `details[]` seguindo `_Requirements: RF-5`.
- Formato de path de erro: `root.<field>[i].<subfield>`, garantindo rastreabilidade para `_Requirements: RF-1, RNF-1`.

Normalização Monetária
- Utilitários em `src/normalizer.js` (`normalizeMonetaryValue`, `normalizePorConta`) convertem valores BR/US/numerics para número com arredondamento half-up (2 casas).
- `normalizePorConta` retorna nova coleção e meta `{ localeBR, localeUS, numeric }`, atendendo `_Requirements: RF-2, RNF-1, RNF-5`.
- Testes de cobertura em `tests/normalizer.spec.js`.

Recalculo de Totais
- `src/calculator.js` disponibiliza `recalculateTotals`, recomputando campos principais (`receitaBruta`, `receitaLiquida`, `lucroBruto`, `resultadoLiquido`, etc.) a partir de `porConta` normalizado.
- Soma por `grupo` respeita sinais (ex.: deduções, custos, despesas e impostos retornam positivos) e preserva chaves extras vindas da entrada.
- `tests/totals.spec.js` garante consistência com a amostra baseline e meta `groupSums`.

Margens
- `src/margins.js` calcula `margemBruta` e `margemLiquida` com política `half-up-2dp`, expondo disponibilidade e numeradores/denominadores usados.
- `tests/margins.spec.js` cobre caso baseline, arredondamento e denominador zero.

Assembler (Retorno dre_core.json)
- `src/assembler.js` compõe a resposta final (`periodo`, `moeda`, `totais`, `porConta`, `margem`, `meta`) integrando validação, normalização, recalculo e margens.
- `tests/assembler.spec.js` garante o formato padronizado, meta (`schemaVersion`, `processedAt`, `rounding`, `normalization`, `totals`, `margins`) e tratamento de payloads inválidos.

Samples
- `tests/samples.spec.js` executa `buildDreCore` sobre `dre-baseline.json`, `dre-otimista.json` e `dre-pessimista.json`, validando totais/margens esperados e metas (`processedAt`, `rounding`).

Rastreabilidade
- Ver: `01-dre/specs/2025-10-30-dre-core/requirements.md`
- Ver: `01-dre/specs/2025-10-30-dre-core/design.md`
- Ver: `01-dre/specs/2025-10-30-dre-core/decisions.md`
- Ver: `01-dre/specs/2025-10-30-dre-core/tasks.md`

Próximos passos (quando autorizado para implementar)
1) Confirmar Gates no `decisions.md` (Go/No-Go ≥ 90% confiança).
2) Implementar `dre-core` seguindo `tasks.md` (TDD), respeitando `spec-dev.md`.
3) Validar contra amostras baseline/otimista/pessimista.
