# Jesus Life

Mapa de estudo, sem fins lucrativos, para memorizar os lugares, os acontecimentos, a ordem e a geografia da vida de Jesus, do nascimento em Belém à ascensão. A fonte são os quatro Evangelhos. O tom é de leitura, não de jogo.

O mapa mostra cinquenta e oito pontos em ordem, ligados por um caminho. Vários acontecimentos acontecem no mesmo lugar (o templo, Cafarnaum, o túmulo). Esses pontos são afastados o suficiente para cada um poder ser aberto, e agrupados quando o mapa está distante.

O mapa publicado está em [https://jef-araujo.github.io/jesus-life/](https://jef-araujo.github.io/jesus-life/).

## Princípio

Nada que os Evangelhos não dizem é apresentado como texto bíblico. Tradição, debate e o que o texto não informa ficam na certeza do próprio arquivo: `alta`, `tradicional`, `debatida` ou `indeterminada`.

Uma correção de conteúdo, em pull request, precisa citar o trecho da Escritura em que se apoia. Não se completa o relato com o que o texto não diz. O modo de propor correção ou acontecimento novo está em [CONTRIBUTING.md](CONTRIBUTING.md).

## Como executar

É preciso Node.js 20 ou mais recente.

```bash
npm install
npm run dev
```

O mapa abre em [http://127.0.0.1:3847](http://127.0.0.1:3847). A interface começa em português. O inglês está no seletor de idioma. O texto dos acontecimentos está em português; traduções futuras entram em `translations` dentro de cada acontecimento, sem apagar o texto de base.

A exportação estática, pronta para publicar sem servidor de aplicação:

```bash
npm run build
```

O resultado fica em `out/`. Sem `NEXT_PUBLIC_BASE_PATH`, essa exportação e o `npm run dev` ficam na raiz. A publicação no GitHub Pages define `NEXT_PUBLIC_BASE_PATH=/jesus-life` só nesse build, para que rotas, ícone, arquivos em `public/` e o worker do MapLibre saiam em `/jesus-life`. Os acontecimentos (`data/events.json`) e os textos de interface (`locales/`) entram no pacote JavaScript, servido com o mesmo prefixo.

Cada push em `main` constrói essa exportação e publica com as ações oficiais do GitHub Pages. Os mapas vêm do [OpenFreeMap](https://openfreemap.org/) (estilo Positron), sem chave de API. A atribuição do mapa deve permanecer visível. `npm run dev` e `npm run build` copiam o worker do MapLibre para `public/` antes de subir o mapa.

## Os dados

`data/events.json` é a cópia exata do arquivo revisado. O relatório da revisão está em `data/revisao-events.md`. Não se reescreve o texto bíblico desse JSON: correções entram por pull request, citando a Escritura, e substituem o arquivo.

Cada acontecimento traz `phase`, `title`, `location`, `region`, `summary`, `scriptures`, `characters`, `coordinates`, `companions`, `approx_period`, `jewish_context`, `historical_notes`, `certainty` e `review_notes`. A certeza usa as palavras da revisão: `alta`, `tradicional`, `debatida`, `indeterminada`, às vezes compostas com `/`. O mapa só colore o ponto; o texto da certeza permanece o do arquivo. `review_meta` guarda quem revisou, a cronologia adotada, a política de texto e a lista de lacunas da revisão, agora marcadas como acrescentadas, cada uma com o `event_id`.

`npm run validate`, chamado pelo build, exige os cinquenta e oito acontecimentos numerados de 1 a 58 e recusa um arquivo marcado como provisório. Também exige que cada item de `suggested_missing_events` esteja marcado como acrescentado e aponte para o acontecimento de mesmo título.

Campos que podem ganhar tradução depois, dentro de `translations.en` ou `translations.pt-BR`, sem apagar o texto de base: `title`, `place`, `summary`, `approx_period`, `jewish_context`, `historical_notes`, `review_notes`, `companions` e `characters`.

## Licença

O código do aplicativo está sob a licença MIT, no arquivo [LICENSE](LICENSE).

Os dados bíblicos e as notas (`data/events.json` e `data/revisao-events.md`) são oferecidos para reuso não comercial, com atribuição a este projeto e à revisão registrada em `review_meta`. Não há, no arquivo, outra escolha de licença que substitua esta.

## A caminhada

Sobre o mapa há uma caminhada: o caminho pontilhado segue a ordem dos acontecimentos, um grupo de figuras encapuzadas avança de espaço em espaço, e as fases já abertas ficam marcadas neste navegador (`localStorage`, com opção de recomeçar). O painel «Quem está com Jesus» acende a companhia só a partir do trecho em que os Evangelhos a nomeiam. Silhueta apagada não é presença. José deixa de aparecer depois do encontro no templo (Lc 2:41-52); o texto não diz o que ocorreu com ele. Natanael e Bartolomeu, Mateus e Levi, Tadeu e Judas filho de Tiago ficam com a ressalva de que a identificação é tradicional onde o texto não a faz. O outro discípulo de Jo 1:35-40 não é tratado como João.

O tabuleiro é um pergaminho com uma cercadura geométrica. O relevo e a água vêm do OpenFreeMap; estradas, números de via, estacionamento, ônibus, hospitais e os nomes modernos de países e cidades não entram no desenho. Os nomes são os lugares do arquivo, mais Galileia, Samaria, Judeia, Pereia, a Decápolis, o mar da Galileia, o Jordão e o mar Morto. A fuga para o Egito permanece na coordenada do arquivo, num letreiro «Egito», sem puxar o recorte inicial até o Sinai. A atribuição do mapa continua visível.

Cada fase guarda um espaço para uma ilustração histórica. Esse espaço está vazio de propósito.

## O quiz

O quiz, em `features/quiz`, lê os acontecimentos só por `lib/events.ts`. Há três modos: lugar, ordem e relato, em português e em inglês. Uma resposta certa avança o grupo um espaço. Uma resposta errada mostra o relato e a Escritura da ficha e leva o mapa ao espaço certo. Onde a certeza não é só alta, a pergunta de lugar não trata o ponto como o lugar exato do versículo. A rodada começa pelos espaços já abertos, com opção do caminho todo. A conta fica neste navegador. Não há placar público.

## O que fica para depois

A ilustração histórica de cada acontecimento. `features/scenes` desenha a placa vazia e `features/sprites` desenha as figuras da caminhada. Os dois continuam lendo os acontecimentos de `lib/events.ts`, sem criar um segundo relato.
