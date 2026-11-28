# Como contribuir

Jesus Life é um mapa de estudo, sem fins lucrativos, da vida de Jesus segundo os quatro Evangelhos. Correções e acréscimos são bem-vindos. O tom do projeto é de leitura reverente.

## Princípio

Nada que os Evangelhos não dizem é apresentado como texto bíblico.

- Toda correção de conteúdo cita o trecho dos Evangelhos em que se apoia (livro, capítulo e versículos). Sem essa citação, a alteração de texto não é aceita.
- Tradição posterior, lugar não nomeado pelo texto e ponto debatido entre os relatos ficam rotulados na `certainty`. Use as palavras da revisão: `alta` (o texto diz), `tradicional` (tradição de lugar ou de identificação), `debatida` (ordem, data ou identificação discutida), `indeterminada` (o texto não informa). Quando couber mais de uma, una com ` / `, como em `alta (evento) / tradicional (local)`.
- Notas de harmonia, de manuscrito ou de história vão em `historical_notes` ou `review_notes`. Não entram no `summary` como se fossem o relato.
- Atos pode ser citado como paralelo, nunca como se fosse um dos quatro Evangelhos. O próprio arquivo já faz isso na Ascensão (`At 1:9-12`), com a ressalva em `review_meta.text_policy`.

## Correção de um acontecimento

1. Abra uma issue com o modelo «Correção de dados», ou vá direto ao pull request se a mudança for pequena e a citação já estiver clara.
2. Edite só o que a citação pede em `data/events.json`. Não reescreva o restante do relato.
3. Se a correção mudar um fato, uma referência, um companheiro ou uma certeza, registre uma linha em `review_notes` desse acontecimento dizendo o que mudou e o versículo.
4. Rode `npm run validate` e `npm run build`.

## Propor um acontecimento novo

Os cinquenta e oito pontos atuais são o conjunto revisado, já com as lacunas que a revisão tinha sugerido. Um acontecimento novo não entra no meio da lista sem uma proposta.

1. Abra uma issue com o modelo «Novo acontecimento» antes de abrir o pull request.
2. Diga o título, o lugar, as coordenadas que propõe, a fase em que ele entraria e por que os cinquenta e oito pontos atuais não o cobrem.
3. Cite os Evangelhos que narram a cena. Se o lugar exato não estiver no texto, a `certainty` precisa dizer `tradicional`, `debatida` ou `indeterminada`.
4. A issue serve para combinar o número (`id`) e a ordem. O pull request só renumera os acontecimentos seguintes quando essa ordem estiver aceita. `npm run validate` exige ids de 1 a 58 sem repetição; se o total deixar de ser 58, o validador também precisa ser atualizado no mesmo pull request, com o motivo na descrição.

As sugestões da revisão estão em `review_meta.suggested_missing_events` e em **Sobre** no mapa, marcadas como acrescentadas, com o `event_id`. Não são uma segunda lista de pontos fora do mapa.

## Erro do aplicativo

Para falha de mapa, de navegação ou de build, use o modelo «Erro». Inclua o que fez, o que esperava e o navegador. Não é preciso citar versículo, a menos que o erro seja de conteúdo.

## Ambiente

É preciso Node.js 20 ou mais recente.

```bash
npm ci
npm run dev
```

O mapa abre em http://127.0.0.1:3847. `npm run build` valida os acontecimentos e gera a exportação estática em `out/`. Não envie `node_modules`, `.next`, `out/` nem `public/maplibre-gl-worker.mjs`: o worker é copiado do MapLibre na hora do build.

O código do aplicativo está sob a licença MIT. Os dados bíblicos e as notas têm o uso descrito no README.
