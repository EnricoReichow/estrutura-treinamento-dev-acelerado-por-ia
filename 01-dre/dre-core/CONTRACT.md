# dre-core — Contrato (I/O) e Regras

Status: Spec-only. Este contrato guia a futura implementação.

## Entrada: dre.json (simulador)
Campos obrigatórios:
- `schemaVersion: number` (default 1)
- `periodo: string` (ex.: `"2025-01"`)
- `moeda: string` (ISO 4217, ex.: `"BRL"`)
- `totais: object` (campos serão recalculados; chaves extras podem existir)
- `porConta: Array<{ id: string, nome: string, grupo: 'receita'|'deducao'|'custo'|'despesa'|'imposto'|'outras', valor: string|number }>`

## Normalização
- `valor` aceita formatos BR/US: `"R$ 1.234,56"`, `"1.234,56"`, `"1,234.56"`, `"1234.56"`, `"-500"`.
- Conversão para número decimal com 2 casas; arredondamento half‑up.
- Registrar contadores: `{ localeBR, localeUS, numeric }`.
- Funções de suporte: `normalizeMonetaryValue` (unitário) e `normalizePorConta` (coleção) em `src/normalizer.js`, retornando meta de normalização acumulada.

## Schema
- Versão atual: `v1` (`01-dre/dre-core/src/schema/v1/dre-core.schema.json`)
- Path de erro padrão: `root.<field>[i].<subfield>`

## Recalculo de Totais
Agregação por `grupo` em `porConta[]` e fórmulas:
- `receitaBruta = sum(receita)`
- `deducoes = abs(sum(deducao))`
- `receitaLiquida = receitaBruta - deducoes`
- `custoProdutosServicos = abs(sum(custo))`
- `lucroBruto = receitaLiquida - custoProdutosServicos`
- `despesasOperacionais = abs(sum(despesa))`
- `resultadoOperacional = lucroBruto - despesasOperacionais`
- `outrasReceitasDespesas = sum(outras)` (pode ser negativa)
- `resultadoAntesIR = resultadoOperacional + outrasReceitasDespesas`
- `impostoRenda = abs(sum(imposto))`
- `resultadoLiquido = resultadoAntesIR - impostoRenda`
- Suporte em `src/calculator.js` (`recalculateTotals`) gera `meta.groupSums` e preserva chaves extras originais de `totais`.

Regras de sinais nos totais: `deducoes`, `custoProdutosServicos`, `despesasOperacionais`, `impostoRenda` são positivos; `outrasReceitasDespesas` preserva o sinal.

## Margens
- `margemBruta = (lucroBruto / receitaLiquida) * 100` (2 casas)
- `margemLiquida = (resultadoLiquido / receitaLiquida) * 100` (2 casas)
- Suporte em `src/margins.js` (`calculateMargins`) com política `half-up-2dp`, retornando disponibilidade e rastreabilidade dos numeradores/denominadores usados.

## Saída: dre_core.json
```
{
  "periodo": string,
  "moeda": string,
  "totais": {
    "receitaBruta": number,
    "deducoes": number,
    "receitaLiquida": number,
    "custoProdutosServicos": number,
    "lucroBruto": number,
    "despesasOperacionais": number,
    "resultadoOperacional": number,
    "outrasReceitasDespesas": number,
    "resultadoAntesIR": number,
    "impostoRenda": number,
    "resultadoLiquido": number,
    "...extras": any
  },
  "porConta": Array<{ id, nome, grupo, valor: number }>,
  "margem": { "margemBruta": number, "margemLiquida": number },
  "meta": {
    "schemaVersion": number,
    "processedAt": string,
    "rounding": "half-up-2dp",
    "normalization": { "localeBR": number, "localeUS": number, "numeric": number },
    "totals": { "groupSums": object, "recomputedKeys": string[] },
    "margins": {
      "availability": { "margemBruta": boolean, "margemLiquida": boolean },
      "numerators": { "margemBruta": number, "margemLiquida": number },
      "denominators": { "receitaLiquida": number }
    }
  }
}
```
- Implementação orquestrada por `src/assembler.js` (`buildDreCore`), que reutiliza validação, normalização, recalculo e margens para gerar a resposta padronizada.

## Erros (400)
```
{
  "code": "VALIDATION_ERROR",
  "message": "Invalid dre.json",
  "details": [ { "path": "root.porConta[3].valor", "error": "type", "expected": "string|number", "got": "object" } ],
  "hint": "Corrija os campos indicados e reenvie"
}
```
- Função de suporte: `validatePayload(payload)` devolve `{ ok: false, error }` quando houver violações, onde `error.statusCode = 400` e `error.body` segue o contrato acima.

## Rastreabilidade
- Requirements: `01-dre/specs/2025-10-30-dre-core/requirements.md`
- Design/Arquitetura: `01-dre/specs/2025-10-30-dre-core/design.md`
- Decisões/Políticas: `01-dre/specs/2025-10-30-dre-core/decisions.md`
- Tarefas: `01-dre/specs/2025-10-30-dre-core/tasks.md`
