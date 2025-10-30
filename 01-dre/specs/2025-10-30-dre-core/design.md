# Design — dre-core

## Contexto e Limites
O `dre-core` é um processador puro de DRE que recebe um `dre.json` do simulador, valida/normaliza os dados financeiros, recalcula totais e margens e retorna um `dre_core.json` padronizado. Não persiste estado e não integra fontes externas.

## Diagrama de Contexto (Mermaid)
```mermaid
flowchart LR
  Simulador[[Simulador]] -->|dre.json| Core[(dre-core)]
  Core -->|dre_core.json| Consumidor[[API/Serviço Consumidor]]
  Core -.->|Erros 400| Consumidor
```

## C4 — Containers (alto nível)
```mermaid
flowchart TB
  subgraph ConsumerSide[Consumidor]
    API[API/Serviço] 
  end
  subgraph Processing[dre-core]
    Validator[Schema Validator]
    Normalizer[Currency Normalizer]
    Calculator[Totals & Margin Calculator]
    Formatter[Output Formatter]
    ErrorBuilder[Error Builder]
  end
  Simu[Simulador] -->|dre.json| Validator
  Validator --> Normalizer
  Normalizer --> Calculator
  Calculator --> Formatter
  Validator -.-> ErrorBuilder
  Normalizer -.-> ErrorBuilder
  API -->|chama| Formatter
```

## C4 — Components (dentro do dre-core)
```mermaid
flowchart LR
  Input[Input Parser] --> SchemaValidator
  SchemaValidator --> CurrencyNormalizer
  CurrencyNormalizer --> RulesEngine
  RulesEngine --> TotalsCalculator
  TotalsCalculator --> MarginCalculator
  MarginCalculator --> OutputAssembler
  SchemaValidator -.-> ErrorCollector
  CurrencyNormalizer -.-> ErrorCollector
  RulesEngine -.-> ErrorCollector
  ErrorCollector --> OutputAssembler
```

## Sequência — Caminho Feliz
```mermaid
sequenceDiagram
  participant S as Simulador
  participant C as Consumidor
  participant D as dre-core
  S->>D: POST dre.json
  D->>D: Validar esquema
  D->>D: Normalizar valores monetários
  D->>D: Recalcular totais
  D->>D: Calcular margem(ns)
  D-->>C: 200 dre_core.json
```

## Sequência — Erro de Validação
```mermaid
sequenceDiagram
  participant S as Simulador
  participant C as Consumidor
  participant D as dre-core
  S->>D: POST dre.json
  D->>D: Validar esquema
  D-->>C: 400 {code,message,details[],hint}
```

## Regras/Políticas (resumo)
- Schema mínimo (ver decisions.md) para `periodo`, `totais` e itens de `porConta[]`.
- Política de normalização: aceitar variações BR/US (símbolo, separadores); valores resultam numéricos.
- Fórmulas de totais/margem: ver decisões e fórmulas definidas em `decisions.md`.
- Arredondamento: consistente e documentado em `decisions.md`.

## Payloads de Entrada e Saída (exemplos)

Exemplo — Entrada (`dre.json` do simulador):
```json
{
  "schemaVersion": 1,
  "periodo": "2025-01",
  "moeda": "BRL",
  "totais": {
    "receitaBruta": 100000,
    "deducoes": 10000,
    "receitaLiquida": 90000
  },
  "porConta": [
    { "id": "R1", "nome": "Vendas", "grupo": "receita", "valor": 100000 },
    { "id": "D1", "nome": "Impostos sobre vendas", "grupo": "deducao", "valor": -10000 },
    { "id": "C1", "nome": "COGS / Custo", "grupo": "custo", "valor": -40000 },
    { "id": "E1", "nome": "Marketing", "grupo": "despesa", "valor": -15000 },
    { "id": "E2", "nome": "G&A", "grupo": "despesa", "valor": -10000 },
    { "id": "O1", "nome": "Outras receitas/despesas", "grupo": "outras", "valor": -2000 },
    { "id": "T1", "nome": "Imposto de Renda", "grupo": "imposto", "valor": -4600 }
  ]
}
```

Exemplo — Saída (`dre_core.json` padronizado):
```json
{
  "periodo": "2025-01",
  "moeda": "BRL",
  "totais": {
    "receitaBruta": 100000,
    "deducoes": 10000,
    "receitaLiquida": 90000,
    "custoProdutosServicos": 40000,
    "lucroBruto": 50000,
    "despesasOperacionais": 25000,
    "resultadoOperacional": 25000,
    "outrasReceitasDespesas": -2000,
    "resultadoAntesIR": 23000,
    "impostoRenda": 4600,
    "resultadoLiquido": 18400
  },
  "porConta": [
    { "id": "R1", "nome": "Vendas", "grupo": "receita", "valor": 100000 },
    { "id": "D1", "nome": "Impostos sobre vendas", "grupo": "deducao", "valor": -10000 },
    { "id": "C1", "nome": "COGS / Custo", "grupo": "custo", "valor": -40000 },
    { "id": "E1", "nome": "Marketing", "grupo": "despesa", "valor": -15000 },
    { "id": "E2", "nome": "G&A", "grupo": "despesa", "valor": -10000 },
    { "id": "O1", "nome": "Outras receitas/despesas", "grupo": "outras", "valor": -2000 },
    { "id": "T1", "nome": "Imposto de Renda", "grupo": "imposto", "valor": -4600 }
  ],
  "margem": {
    "margemBruta": 55.56,
    "margemLiquida": 20.44
  },
  "meta": {
    "schemaVersion": 1,
    "processedAt": "YYYY-MM-DDThh:mm:ss.sssZ",
    "rounding": "half-up-2dp",
    "normalization": { "localeBR": 0, "localeUS": 0, "numeric": 7 }
  }
}
```

Observações:
- A saída recalcula e sobrescreve os totais principais conforme regras; chaves extras eventualmente presentes em `totais` de entrada podem ser preservadas.
- Os valores de `processedAt` e contadores de `normalization` são ilustrativos.
- Ver também `01-dre/dre-core/CONTRACT.md` para o contrato completo.
