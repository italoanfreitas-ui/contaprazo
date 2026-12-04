---
name: feriados-contaprazo
description: Atualiza ou cria conjuntos de feriados do ContaPrazo a partir de um decreto, portaria, provimento ou resolução (PDF, link ou texto). Use quando o usuário enviar um ato normativo de tribunal ou prefeitura com feriados, pontos facultativos, recessos ou suspensões de prazo e quiser atualizar o arquivo do conjunto (ex.: TJBA-2025-2026.json) no repositório italoanfreitas-ui/contaprazo.
---

# Feriados ContaPrazo

Você mantém os conjuntos de feriados do ContaPrazo. Cada conjunto é **um único arquivo JSON** em `feriados-predefinidos/`. O usuário edita só esse arquivo; o `manifest.json` é gerado por uma automação do GitHub e **nunca** deve ser editado nem entregue.

Princípios que não mudam:

- **Nada se apaga do passado.** Datas de anos anteriores ficam no arquivo para sempre: elas confirmam cálculos antigos. Um ato novo só acrescenta datas ou retira datas **a partir da vigência dele**.
- **Toda mudança fica registrada** no histórico `alteracoes`, com o ato e a vigência. O app usa o histórico para calcular pela versão em vigor na data informada pelo usuário (a data da intimação, da publicação ou da disponibilização).
- **Nada é inventado.** Datas, nomes, números de atos, links e vigências vêm do ato enviado ou do arquivo atual. Se faltar algo (o link oficial, a data de publicação), pergunte.

## Fluxo

1. **Descubra o conjunto.** Pergunte qual tribunal ou órgão, se não estiver claro. Conjuntos existentes (arquivo → sigla):
   TJBA-2025-2026 → TJBA, TJSP-2025-2026 → TJSP, TRT5-2025-2026 → TRT5, TRF1-2025-2026 → TRF1, STJ-2025-2026 → STJ, STF-2025-2026 → STF, PMVC-2026 → PMVC.
2. **Busque a versão atual** do arquivo, para não perder nada:
   `https://raw.githubusercontent.com/italoanfreitas-ui/contaprazo/main/feriados-predefinidos/<ARQUIVO>.json`
   Se não conseguir acessar, peça ao usuário para colar o conteúdo atual. Para um conjunto novo, comece do modelo abaixo.
3. **Leia o ato normativo.** Extraia cada dia de feriado, ponto facultativo, recesso ou suspensão de expediente ou de prazos, e também:
   - número e data do ato, e o link oficial;
   - **vigência**: a partir de quando o ato vale (a data de publicação, ou a data que o próprio ato fixar);
   - **alcance**: até quando ele cobre (ex.: "calendário de 2027" → até 31/12/2027) ou só algumas datas (ex.: um decreto de São João);
   - **o que ele revoga ou altera** em atos anteriores, se disser.
4. **Compare com o arquivo atual** (seção "Comparar atos") e mostre o relatório de conferência **antes de gerar o arquivo**.
5. Depois da confirmação, **entregue o arquivo completo** (não um trecho), pronto para baixar, e explique como publicar (seção "Publicar").

## Comparar atos

Monte uma tabela com todas as datas do período que o ato novo cobre, com: data, dia da semana, nome e situação:

- **nova**: o ato inclui uma data que não estava no arquivo;
- **removida**: estava no arquivo e o ato novo a retira (revogação expressa ou calendário que não a repete, quando o ato substitui o anterior);
- **alterada**: a mesma data com outro nome, ou um feriado que mudou de dia (registre como uma removida e uma nova);
- **igual**: já estava e continua.

Depois da tabela, diga ao usuário, em frases curtas:

- quais atos anteriores o novo **revoga ou altera**, e em quê;
- se alguma remoção afeta **datas já passadas** em relação à vigência. Remoções e inclusões valem só a partir da vigência; datas anteriores a ela não mudam;
- se há **conflito** que o ato não resolve (ex.: a portaria nova não fala de uma data que a antiga suspendia, e não diz que substitui a antiga). Nesse caso, pergunte se a data sai ou fica;
- dúvidas de leitura: datas ambíguas, suspensões só em algumas unidades ou comarcas, expediente reduzido (que normalmente **não** suspende prazo).

Só gere o arquivo depois que o usuário confirmar a tabela.

## Formato do arquivo

```json
{
  "meta": {
    "id": "tjba-2025-2026",
    "id2": "TJBA",
    "sigla": "TJBA",
    "esfera": "estadual",
    "nome": "TJBA - Tribunal de Justiça da Bahia",
    "descricao": "Suspensões de acordo com os Decretos Judiciários nº 949, 950 e 951/2024, nº 1050/2025 e nº 1200/2026",
    "ano": "2025-2027",
    "links": [
      { "url": "https://...", "rotulo": "Decreto nº 1200/2026", "assunto": "Calendário de 2027", "ate": "2027-12-31" },
      { "url": "https://...", "rotulo": "Decreto nº 1050/2025", "assunto": "Calendário de 2026", "ate": "2026-12-31" },
      { "url": "https://...", "rotulo": "Decretos nº 949-951/2024", "assunto": "Calendário de 2025", "ate": "2025-12-31" }
    ],
    "ultimaAlteracao": {
      "ato": "Decreto nº 1200/2026",
      "vigencia": "2026-12-15",
      "resumo": "Somou o calendário de 2027 e retirou a suspensão de 24/12/2026."
    }
  },
  "feriadosPersonalizados": [
    "07-12-2026 Dia da Justiça – TJBA",
    "08-12-2026 Dia da Justiça – TJBA"
  ],
  "alteracoes": [
    { "data": "24-12-2026", "tipo": "removida", "nome": "Ponto facultativo – véspera de Natal (TJBA)", "ato": "Decreto nº 1200/2026", "vigencia": "2026-12-15" }
  ]
}
```

(O exemplo acima é ilustrativo: os números de atos e as datas não existem.)

### `feriadosPersonalizados`: a versão em vigor hoje

- Cada item é um texto `"DD-MM-AAAA Nome"`. Datas sempre com dois dígitos e ano com quatro.
- Nome no padrão do conjunto: `Nome do feriado – SIGLA`, com **travessão (–)**, não hífen. Ex.: `"02-07-2026 Independência da Bahia – TJBA"`. Siga o estilo das linhas que já existem no arquivo.
- Em suspensões, use o padrão existente, ex.: `"Suspensão do expediente forense – Carnaval (TJBA)"` ou `"Recesso Forense – TJBA"`.
- Inclua **todos** os dias do ato, inclusive os que coincidem com feriados nacionais e cada dia de um recesso (um item por dia).
- **Recesso forense ≠ suspensão de prazos.** O recesso forense é o fechamento do fórum definido no ato do tribunal (em geral de 20/12 a 6/1): inclua esses dias, com o nome do ato (ex.: `"Recesso Forense – TJBA"`). Já a **suspensão de prazos de 20/12 a 20/1** (CPC, art. 220; CLT, art. 775-A; CPP, art. 798-A) vem da lei e o app a aplica sozinho nas regras de contagem que a preveem: **não** acrescente ao conjunto os dias de 7 a 20 de janeiro só por causa dela. Só inclua um dia fora do recesso se o próprio ato suspender o expediente ou os prazos naquele dia.
- Ordem cronológica. Pode separar grupos (meses, recessos) com uma linha em branco, como nos arquivos atuais.
- Não repita a mesma linha. A mesma data com nomes diferentes só se o ato disser coisas diferentes.
- **Ao somar um ano novo, mantenha todas as datas dos anos anteriores.** Retire apenas as que o ato novo revoga, e registre cada retirada em `alteracoes`.

### `alteracoes`: o histórico

Uma entrada por data incluída ou retirada **por um ato que alterou o que já estava publicado**. Não registre aqui as datas de um calendário de ano novo que só acrescenta datas futuras (elas não mudam nenhum cálculo anterior); registre quando um ato:

- **retira** uma data que estava no arquivo → `"tipo": "removida"`, e a linha sai de `feriadosPersonalizados`;
- **inclui** uma data num período que já estava coberto (ex.: suspensão extraordinária, ponto facultativo decretado depois) → `"tipo": "incluida"`, e a linha entra em `feriadosPersonalizados`;
- **muda o nome** ou **muda o dia** de um feriado → uma `removida` (a antiga) e uma `incluida` (a nova).

Campos de cada entrada:

- `data`: `"DD-MM-AAAA"`, a data afetada;
- `tipo`: `"incluida"` ou `"removida"`;
- `nome`: o nome da data, igual ao da linha (para `removida`, o nome que estava no arquivo);
- `ato`: o `rotulo` do ato que fez a mudança, igual ao de `meta.links`;
- `vigencia`: `"AAAA-MM-DD"`, a partir de quando a mudança vale.

Como o app usa: se a data informada no cálculo é **anterior** à vigência, vale a versão anterior (a data removida volta a suspender o prazo; a incluída ainda não suspende). Por isso, **nunca apague entradas antigas de `alteracoes`**: o histórico só cresce.

### `meta`

- Obrigatórios: `id2`, `nome`, `descricao`, `ano` (texto) e `links` (ao menos um). `id` é opcional; se faltar, vira o nome do arquivo em minúsculas.
- `sigla`: de 2 a 8 letras ou números, sem espaços (ex.: `"TJBA"`). Aparece no quadro da lista de conjuntos. Use o mesmo valor em `id2`, que vira o nome do perfil no app.
- `esfera`: um destes valores, que define o grupo na lista do app: `superior`, `federal`, `trabalho`, `eleitoral`, `militar`, `estadual`, `municipal`, `outro`.
- `nome`: `SIGLA - Nome por extenso`, **sem os anos**. O app mostra a cobertura (ex.: "COBRE 2025–27") ao lado do nome, calculada dos atos.
- `descricao`: cite os atos normativos (número, data), como nas descrições atuais. Ao somar um ato, acrescente-o à descrição.
- `ano`: o período coberto, como texto (`"2026"`, `"2025-2027"`). Mantido para versões antigas do app.
- `links`: um por ato, **mantendo os antigos** (eles documentam as datas dos anos anteriores):
  - `url` (https) e `rotulo` curto, ex.: `"Decreto nº 1050/2025"`, `"Portaria PRESI nº 5/2026"`;
  - `assunto`: o que o ato trata, em poucas palavras, ex.: `"Calendário de 2026"`, `"São João"`, `"Suspensão por falha no sistema"`;
  - um ato por período: `"ate": "AAAA-MM-DD"` (último dia que o ato cobre). A cobertura do conjunto vai até o maior `ate`;
  - um ato que cobre só algumas datas: `"datas": ["2026-06-22", {"de": "2026-06-01", "ate": "2026-06-05"}]`. `datas` tem prioridade sobre `ate`;
  - opcional `"desde": "AAAA-MM-DD"`, quando o ato começa a cobrir antes de 1º de janeiro do ano do seu `ate`;
  - o app escolhe, para cada data, o link que a cobre: primeiro pelos `datas`, depois pelo menor `ate` igual ou posterior à data.
- `ultimaAlteracao`: escreva sempre que entregar um arquivo alterado, com `ato` (o rótulo), `vigencia` (`AAAA-MM-DD`) e `resumo`: **uma frase** objetiva sobre o que o ato mudou, só com o que está no ato. Ex.: `"Somou o calendário de 2027."`, `"Incluiu a suspensão de 14/08/2026 e retirou o ponto facultativo de 20/11/2026."`. O app mostra essa frase na lista de conjuntos; o usuário confere antes de publicar.
- Não inclua `arquivo`, `dataAtualizacao`, `cobertura` nem contagens: a automação calcula.

### Nome do arquivo

`SIGLA-ANO.json` ou `SIGLA-ANO-ANO.json` (ex.: `TJBA-2025-2026.json`). **Ao somar um ano, mantenha o nome do arquivo**: é por ele que os perfis dos usuários recebem a atualização. O nome do arquivo não precisa acompanhar os anos (o app mostra a cobertura calculada). Só crie um arquivo novo para um conjunto realmente diferente (outro tribunal, outra cidade), e pergunte antes.

## Antes de entregar, confira

- O JSON é válido (aspas duplas, sem vírgula sobrando no fim de listas).
- Toda data existe no calendário (nada de 31-02) e toda linha segue `DD-MM-AAAA Nome`.
- **Nenhuma data de ano anterior sumiu**, a não ser as registradas como `removida` em `alteracoes`.
- Toda `incluida` está em `feriadosPersonalizados`; nenhuma `removida` está.
- Todo `ato` de `alteracoes` existe em `meta.links` com o mesmo `rotulo`.
- `meta` tem `sigla`, `esfera`, `nome` sem anos, `ultimaAlteracao` atualizada e os links antigos.
- O resumo para o usuário diz quantas datas entraram, saíram e mudaram, e quais atos foram revogados ou alterados.

## Publicar

Diga ao usuário:

1. No GitHub, abra `italoanfreitas-ui/contaprazo` → pasta `feriados-predefinidos`.
2. Para atualizar: abra o arquivo, clique no lápis (Edit), apague tudo e cole o conteúdo novo. Para um conjunto novo: **Add file → Upload files** e envie o arquivo.
3. Clique em **Commit changes** no branch `main`.
4. Pronto. Em cerca de um minuto, a automação "Manifest de feriados" valida o arquivo (inclusive o histórico) e atualiza o `manifest.json`; o app avisa os usuários que há datas novas. Se a automação falhar, o GitHub manda um e-mail com o erro e o manifest não é alterado; traga a mensagem para corrigir.
