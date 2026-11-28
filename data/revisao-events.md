# Revisão teológica, bíblica e histórica — events.json (Jesus Life)

**Arquivo revisado:** `/workspace/jesus-life/events.original.json` (50 eventos, 6 chaves de topo: project, description, version, language, source, events).  
**Versão corrigida:** `/workspace/jesus-life/events.reviewed.json` (esquema original preservado + campos opcionais `certainty` e `review_notes` por evento + `review_meta` no topo).  
**Data da revisão:** 28/11/2026.

## 1. Resumo

- **50 eventos** revisados; **139 correções/ajustes por evento** (mais 6 observações de estrutura e 7 eventos faltantes sugeridos).
- **Referências bíblicas:** todos os 117 intervalos de versículos (primeiro e último versículo de cada citação) existem e correspondem ao episódio. Não há referência inexistente. Os problemas de referência são de adequação (ex.: Mt 1:18-25 sem Belém; Jo 1:29-34 não narra o batismo; faltavam Jo 13:31-17:26 e Mt 2:16-18).
- **Erros factuais/teológicos mais sérios:** evento 48 (Tomé presente na primeira aparição, contra Jo 20:24); evento 3 (pastores 'adoram o menino', contra Lc 2:20); evento 8 (data c. 6–8 d.C. incompatível com nascimento + 12 anos); evento 42 ('Os Doze' no Getsêmani sem Judas); evento 25 ('centurião romano' não está no texto); evento 30 e 28 (regiões: Cesareia de Filipe e Betsaida ficam na tetrarquia de Filipe, não na Galileia de Antipas).
- **Contexto:** 27 eventos tinham contexto judaico/histórico/período genérico idêntico (placeholder). Todos foram reescritos.
- **Regra 'sem extra-bíblico como bíblico':** tradições sinalizadas (estábulo/gruta, 25/12, 3 Reis, Natanael = Bartolomeu, 'João' = discípulo amado, Cenáculo, locais tradicionais) agora aparecem rotuladas em `historical_notes`/`certainty`.

### Problemas por categoria

| Categoria | Qtde |
|---|---|
| Referências bíblicas | 6 |
| Ordem cronológica / harmonização | 22 |
| Geografia e coordenadas | 25 |
| Companions / personagens | 24 |
| Contexto judaico e histórico | 46 |
| Extra-bíblico apresentado como bíblico | 12 |
| Eventos faltantes | 11 |
| Estrutura / JSON | 6 |
| **Total** | **152** |

> A contagem reúne ajustes por evento (tabela 3), observações de estrutura (seção 5) e eventos faltantes (seção 4). Um mesmo evento pode ter vários problemas.

## 2. Convenções

- **certainty**: `alta` = texto explícito; `tradicional` = local/identificação por tradição; `debatida` = ordem/data/identificação discutida pelos estudiosos; `indeterminada` = o texto não informa.
- **Cronologia adotada:** nascimento c. 6–4 a.C.; batismo c. 27 d.C.; crucificação em sexta-feira, 14 de Nisã (7 de abril de 30 d.C.; alternativa 3 de abril de 33 d.C.). Sempre aproximada.
- Citações dos Evangelhos em língua portuguesa abreviadas (Mt, Mc, Lc, Jo); Atos = At.

## 3. Tabela de correções por evento

| id | Evento | Cat. | Problema | Correção | Fonte bíblica |
|---|---|---|---|---|---|
| 1 | Anunciação a Maria | CTX | approx_period igual ao do nascimento (c. 6–4 a.C.), mas a Anunciação precede o nascimento (~9 meses) | c. 7–5 a.C. | Lc 1:26,36; Mt 2:1 |
| 1 | Anunciação a Maria | CTX | jewish_context genérico ('promessa messiânica') | Citar a promessa davídica explicitamente e José 'da casa de Davi' | Lc 1:27,32-33 |
| 2 | Nascimento de Jesus | REF | Mt 1:18-25 não cita Belém | Acrescentar Mt 2:1 | Mt 2:1; Lc 2:4-7 |
| 2 | Nascimento de Jesus | CTX | Nota histórica une censo de Augusto e Herodes sem sinalizar o problema de Lc 2:2 (Quirino, 6 d.C.) | Rotular como debatido e explicar | Lc 2:2; Josefo, Ant. 18.1-2 |
| 2 | Nascimento de Jesus | GEO | Coordenadas apontam para o centro de Belém, sem referência ao local tradicional | Basílica da Natividade (31.7043, 35.2074) marcado como tradicional | Lc 2:4-7 |
| 2 | Nascimento de Jesus | EXTRA | Risco de 'estábulo/gruta/25 de dezembro' vistos como bíblicos | Nota explícita de que são tradições | Lc 2:7 |
| 2 | Nascimento de Jesus | COMP | 'Jesus (menino)' para um recém-nascido | 'Jesus (recém-nascido)' | Lc 2:7 |
| 3 | Visita dos pastores | EXTRA | Resumo: 'pastores vão adorar o menino' — Lc 2:15-20 fala em ver e glorificar a Deus, não em adorar o menino | Reescrever o resumo conforme Lc 2:16-20 | Lc 2:16-20 |
| 3 | Visita dos pastores | GEO | Mesma coordenada do centro de Belém | Campo dos Pastores (Beit Sahour), rotulado tradicional | Lc 2:8 |
| 3 | Visita dos pastores | CTX | Nota histórica quase vazia | Explicitar o que é texto e o que é tradição | Lc 2:8-12 |
| 4 | Circuncisão e apresentação no Templo | ORD | Ordem Lc 2:22-38 × Mt 2 (Magos/Egito) não sinalizada | Manter apresentação antes dos Magos e anotar o debate | Lc 2:22-39; Mt 2:1-23 |
| 4 | Circuncisão e apresentação no Templo | CTX | Faltavam a oferta dos pobres e a distinção circuncisão (8º dia) × apresentação (40 dias) | Incluir Lv 12 e Ex 13 | Lc 2:21-24; Lv 12:2-8 |
| 4 | Circuncisão e apresentação no Templo | EXTRA | Simeão frequentemente retratado como idoso (tradição); texto não diz | Nota na historical_notes | Lc 2:25-35 |
| 5 | Visita dos Magos | EXTRA | Risco de os 3 Reis Magos serem lidos como bíblicos | Nota explícita: número/nomes/realeza não constam em Mt 2 | Mt 2:1-12 |
| 5 | Visita dos Magos | COMP | Jesus 'menino' (paidion) — correto; mas Mt 2:11 'casa', não manjedoura | Nota histórica | Mt 2:11 |
| 5 | Visita dos Magos | ORD | Sequência Lc 2 × Mt 2 não sinalizada | review_notes com o debate | Lc 2:22-39; Mt 2 |
| 6 | Fuga para o Egito | GEO | Coordenada do Cairo sugere local preciso; Mt 2:13-15 não nomeia lugar | Rotular como 'local não especificado'; usar como pin genérico | Mt 2:13-15 |
| 6 | Fuga para o Egito | FALTA | Massacre dos meninos (Mt 2:16-18) ausente | Incluído nas escrituras e no resumo | Mt 2:16-18 |
| 6 | Fuga para o Egito | EXTRA | Tradições coptas de itinerário no Egito | Nota: tardias, não bíblicas | Mt 2:13-15 |
| 7 | Retorno e estabelecimento em Nazaré | ORD | Mt 2:19-23 × Lc 2:39-40 (Egito omitido por Lucas; ordem Nazaré/Belém) | Sinalizar harmonização como debatida | Mt 2:19-23; Lc 2:39-40 |
| 7 | Retorno e estabelecimento em Nazaré | CTX | Arquelau e Antipas não explicados | Incluídos na historical_notes | Mt 2:22 |
| 8 | Jesus aos 12 anos no Templo | CTX | approx_period 'c. 6–8 d.C.' incompatível com nascimento c. 6–4 a.C. + 12 anos | c. 7–9 d.C. | Lc 2:42 |
| 8 | Jesus aos 12 anos no Templo | CTX | Risco de anacronismo (bar mitzvá) | Alerta explícito | Lc 2:41-42 |
| 8 | Jesus aos 12 anos no Templo | COMP | Parentes/conhecidos no grupo de peregrinos não listados | Incluir 'Parentes e conhecidos' | Lc 2:44 |
| 9 | Ministério de João Batista | CTX | approx_period 'c. 26–27' ignora que Lc 3:1 pode levar a 28/29 | Registrar faixa 26–29 e a escolha c. 27 | Lc 3:1-2 |
| 9 | Ministério de João Batista | CTX | Faltavam Pilatos, Anás/Caifás, tetrarcas e Josefo | Incluídos | Lc 3:1-2 |
| 9 | Ministério de João Batista | GEO | Região 'Judeia' para a Betânia além do Jordão (margem leste, Pereia/Transjordânia) | Local rotulado explicitamente | Jo 1:28 |
| 9 | Ministério de João Batista | ORD | Jo 1:19-28 vem depois do batismo/tentação na ordem de João | Anotar | Jo 1:19-34 |
| 10 | Batismo de Jesus | REF | Jo 1:29-34 não descreve o batismo, só o testemunho posterior | Manter como paralelo e anotar | Jo 1:29-34 |
| 10 | Batismo de Jesus | EXTRA | 'voz do Pai' é inferência (texto: 'uma voz dos céus') | Nota; resumo reformulado | Mt 3:17 |
| 10 | Batismo de Jesus | GEO | Local do batismo é tradição (margem oeste vs leste) | Anotar certeza 'tradicional' | Jo 1:28 |
| 11 | Tentação no deserto | CTX | Paralelo 'aos 40 anos de Israel' apresentado como fato | Rotular como interpretação apoiada em Dt 8 | Mt 4:4; Dt 8:2-3 |
| 11 | Tentação no deserto | GEO | Coordenada genérica do deserto (31.5, 35.4) | Rotular como aproximada/tradicional | Mt 4:1 |
| 11 | Tentação no deserto | ORD | Ordem das tentações difere em Mt × Lc | Nota | Mt 4:5-10; Lc 4:5-12 |
| 12 | Primeiros discípulos | EXTRA | 'Natanael' sem ressalva sobre identificação com Bartolomeu e o 'outro discípulo' (tradição: João) | Nota explícita; 'Outro discípulo (não nomeado)' em companions | Jo 1:40 |
| 12 | Primeiros discípulos | CTX | jewish_context/historical_notes eram texto genérico de ministério | Textos específicos | Jo 1:35-51 |
| 12 | Primeiros discípulos | GEO | Região 'Judeia' para o Jordão oriental | Vale do Jordão (Transjordânia) | Jo 1:28 |
| 13 | Bodas de Caná | GEO | Caná: duas candidatas (Kafr Kanna × Khirbet Qana) | Marcar como debatida | Jo 2:1 |
| 13 | Bodas de Caná | CTX | Textos genéricos | Textos específicos: talhas de purificação | Jo 2:6 |
| 14 | Primeira estada em Cafarnaum | COMP | Faltavam os 'irmãos' citados em Jo 2:12 | Incluídos | Jo 2:12 |
| 14 | Primeira estada em Cafarnaum | CTX | Textos genéricos | Textos específicos | Jo 2:12 |
| 15 | Primeira purificação do Templo (segundo João) | ORD | Jo 2 × Sinóticos (Mt 21:12-13; Mc 11:15-17; Lc 19:45-46): uma ou duas purificações — não sinalizado | Título 'segundo João' e nota de debate; evento 39 renomeado | Jo 2:13-22; Mc 11:15-19 |
| 15 | Primeira purificação do Templo (segundo João) | COMP | Discípulos presentes (Jo 2:17,22) ausentes de companions | Incluídos | Jo 2:17,22 |
| 15 | Primeira purificação do Templo (segundo João) | CTX | Textos genéricos; Jo 2:20 (46 anos) não explorado | Datação via Jo 2:20 | Jo 2:20 |
| 16 | Diálogo com Nicodemos | CTX | Textos genéricos | Textos específicos (Sinédrio, 'mestre em Israel') | Jo 3:1,10 |
| 16 | Diálogo com Nicodemos | GEO | Pin do Templo para uma conversa em local não declarado | Rotulado como indeterminado | Jo 3:1-2 |
| 17 | Mulher samaritana | COMP | Characters inclui Discípulos mas companions não | Alinhar (presentes ao início/fim) | Jo 4:8,27 |
| 17 | Mulher samaritana | CTX | approx_period genérico | c. 27–28 d.C. a partir de Jo 4:35 | Jo 4:35 |
| 17 | Mulher samaritana | CTX | Contexto judeu-samaritano superficial | Gerizim, Pentateuco, expectativa messiânica | Jo 4:9,20,25 |
| 18 | Rejeição em Nazaré | ORD | Lc 4:16-30 × Mt 13:53-58/Mc 6:1-6: uma ou duas visitas | Sinalizar como debatido | Lc 4:16-30; Mc 6:1-6 |
| 18 | Rejeição em Nazaré | CTX | Textos genéricos | Textos específicos | Lc 4:16-21 |
| 19 | Chamado dos pescadores | ORD | Relação Jo 1:35-42 (primeiro contato) × chamado no mar (Mc 1:16-20) e Lc 5:1-11 não explicada | Notas | Jo 1:35-42; Lc 5:1-11 |
| 19 | Chamado dos pescadores | CTX | Textos genéricos | Textos específicos | Mc 1:16-20 |
| 19 | Chamado dos pescadores | COMP | Zebedeu omitido | Incluído | Mc 1:19-20 |
| 20 | Cura do endemoninhado na sinagoga | COMP | characters só tinha Jesus; presentes quatro discípulos e o endemoninhado | Alinhados characters × companions | Mc 1:21,29 |
| 20 | Cura do endemoninhado na sinagoga | CTX | historical_notes sem informação | Incluídas cautelas sobre sinagoga | Lc 7:5 |
| 21 | Cura da sogra de Pedro e outras curas | ORD | Mt 8:14-17 em ordem diferente (Mc/Lc) | Sinalizar | Mt 8:14-17; Mc 1:29-34 |
| 21 | Cura da sogra de Pedro e outras curas | CTX | Textos genéricos | Textos específicos | Mc 1:29-34 |
| 22 | Cura do leproso e do paralítico | COMP | Lista de Pedro, André, Tiago e João não encontra suporte nos textos desses episódios | Substituir por quem o texto cita | Mc 1:40-45; Mc 2:1-12 |
| 22 | Cura do leproso e do paralítico | GEO | Pin em Cafarnaum para um evento sem cidade nomeada (leproso) | Indicar local não especificado | Lc 5:12 |
| 22 | Cura do leproso e do paralítico | ORD | Mt 8:1-4 × Mc 1:40-45 | Sinalizar | Mt 8:1-4 |
| 23 | Chamado de Mateus | COMP | Lista de 4 discípulos não citados no texto | 'Discípulos' genérico | Mc 2:15 |
| 23 | Chamado de Mateus | CTX | Textos genéricos | Publicano, impureza, mesa | Mc 2:14-16 |
| 24 | Sermão do Monte | GEO | Coordenada (32.85, 35.5) sem referência reconhecida | Monte das Bem-aventuranças (tradição) | Mt 5:1 |
| 24 | Sermão do Monte | ORD | Escolha dos Doze (Lc 6:12-16) não existe no arquivo; sermão sem esse antecedente | Evento sugerido | Lc 6:12-17 |
| 24 | Sermão do Monte | ORD | Mt 5–7 × Lc 6:17-49 | Sinalizar | Mt 5:1; Lc 6:17 |
| 25 | Cura do servo do centurião | EXTRA | 'centurião romano' no resumo | 'centurião gentio' (o texto não diz 'romano') | Mt 8:5; Lc 7:2 |
| 25 | Cura do servo do centurião | COMP | 'Discípulos' como acompanhantes: Mt 8:1 cita 'multidões' | Multidão e anciãos emissários | Lc 7:3 |
| 25 | Cura do servo do centurião | CTX | Textos genéricos | Textos específicos | Lc 7:5 |
| 26 | Ressurreição do filho da viúva | COMP | 'Multidão' e a viúva em characters mas não em companions | Alinhados | Lc 7:11-12 |
| 26 | Ressurreição do filho da viúva | CTX | Textos genéricos | Elias/Eliseu, impureza | Lc 7:14-16 |
| 27 | Tempestade acalmada e gadareno | GEO | 'Gadara' × 'Gerasa' (variantes) não explicado; pin no meio do lago | Notas e Kursi como alternativa | Mt 8:28; Mc 5:1; Lc 8:26 |
| 27 | Tempestade acalmada e gadareno | ORD | Mc 4:35 ('naquele dia' após parábolas) × Mt 8:23 | Sinalizar | Mc 4:35; Mt 8:23 |
| 27 | Tempestade acalmada e gadareno | CTX | Textos genéricos | Textos específicos | Mc 5:11-13 |
| 28 | Multiplicação dos pães (5.000) | GEO | Região 'Galileia' para Betsaida (território de Filipe, Gaulanítide) | Corrigir região | Lc 9:10; Jo 12:21 |
| 28 | Multiplicação dos pães (5.000) | EXTRA | Omitia 'sem contar mulheres e crianças' (Mt 14:21): 'cinco mil homens' não é todo o público | Resumo corrigido | Mt 14:21 |
| 28 | Multiplicação dos pães (5.000) | CTX | Datação genérica | Páscoa próxima (Jo 6:4) | Jo 6:4 |
| 29 | Andar sobre as águas | COMP | Pedro não estava em companions | Incluído (Mt 14:28-31) | Mt 14:28-31 |
| 29 | Andar sobre as águas | CTX | Textos genéricos | Vigílias, egō eimi | Mt 14:25-27 |
| 30 | Confissão de Pedro | GEO | Região 'Galileia' | Tetrarquia de Filipe | Mc 8:27; Lc 3:1 |
| 30 | Confissão de Pedro | CTX | Textos genéricos | Messias e neutralidade em Mt 16:18-19 | Mt 16:16-19 |
| 31 | Transfiguração | GEO | Monte 'Tabor ou Hermon' com pin no Tabor e região Galileia | Marcar como debatido; região composta | Mt 17:1; 2Pe 1:18 |
| 31 | Transfiguração | CTX | Textos genéricos | Textos específicos (Lei e Profetas, tendas) | Mt 17:3-5 |
| 31 | Transfiguração | ORD | 'Seis dias' (Mt/Mc) × 'oito dias' (Lc) | Nota | Lc 9:28 |
| 32 | Jesus determina ir a Jerusalém | ORD | Narrativa de viagem de Lucas × cronologia de João (Jo 7–11) | Sinalizar que a sequência 32–37 mistura Lc e Jo | Lc 9:51-19:27; Jo 7:10 |
| 32 | Jesus determina ir a Jerusalém | GEO | Coordenada genérica | Rotulada indicativa | Lc 9:52 |
| 33 | Maria e Marta | GEO | Betânia atribuída a Lc 10:38, que não nomeia a aldeia | Nota: identificação via Jo 11:1 | Lc 10:38; Jo 11:1 |
| 33 | Maria e Marta | ORD | Lc 10:38-42 (viagem) sem ligação cronológica explícita | Sinalizar | Lc 9:51-19:27 |
| 33 | Maria e Marta | COMP | Discípulos em Lc 10:38 ('foram') | Incluídos | Lc 10:38 |
| 34 | Festa dos Tabernáculos | COMP | Discípulos não são citados no episódio (subida em secreto) | Companions = Jesus; irmãos entram em characters | Jo 7:3-10 |
| 34 | Festa dos Tabernáculos | CTX | Ritos da festa: fonte posterior | Sinalizar como contexto | Jo 7:37 |
| 34 | Festa dos Tabernáculos | REF | Passagem textualmente disputada Jo 7:53-8:11 corretamente fora do intervalo | Nota | Jo 7:53-8:11 |
| 35 | Cura do cego de nascença | GEO | Coordenada do Templo para cena que termina no Tanque de Siloé | Coordenada do tanque de Siloé | Jo 9:7 |
| 35 | Cura do cego de nascença | CTX | Textos genéricos | Sábado, expulsão da sinagoga | Jo 9:14,22 |
| 36 | Ressurreição de Lázaro | COMP | Discípulos (Jo 11:7-16, inclusive Tomé) ausentes | Incluídos | Jo 11:7-16 |
| 36 | Ressurreição de Lázaro | ORD | Lázaro antes da subida final; Efraim omitido | Nota | Jo 11:54 |
| 36 | Ressurreição de Lázaro | CTX | Textos genéricos | Textos específicos | Jo 11:17-27 |
| 37 | Bartimeu e Zaqueu | ORD | Entrar × sair de Jericó (Lc 18:35 × Mc 10:46) e um × dois cegos (Mt 20:30) | Sinalizar | Mt 20:29-34; Mc 10:46-52; Lc 18:35-43 |
| 37 | Bartimeu e Zaqueu | GEO | Pin no Tell es-Sultan (Jericó do AT) em vez da Jericó herodiana | Nota | Lc 19:1 |
| 37 | Bartimeu e Zaqueu | CTX | Textos genéricos | Textos específicos | Lc 19:2,9 |
| 38 | Entrada triunfal | FALTA | Unção em Betânia (Jo 12:1-8; Mt 26:6-13; Mc 14:3-9) antes da entrada | Sugerida | Jo 12:1-8 |
| 38 | Entrada triunfal | CTX | Textos genéricos | Sl 118 e Zc 9:9 | Mt 21:4-9 |
| 38 | Entrada triunfal | EXTRA | 'Domingo de Ramos' como dia da semana é tradição | Notado | Jo 12:12 |
| 39 | Purificação do Templo (Sinóticos) | ORD | Mt/Lc (mesmo dia) × Mc (dia seguinte, com a figueira) | Sinalizar; figueira omitida | Mt 21:12,18-22; Mc 11:11-19 |
| 39 | Purificação do Templo (Sinóticos) | CTX | Título 'Segunda purificação' presume que Jo 2 é outro evento | Renomeado 'Purificação do Templo (Sinóticos)' | Jo 2:13-22; Mc 11:15-17 |
| 39 | Purificação do Templo (Sinóticos) | FALTA | Figueira (Mc 11:12-14, 20-25) não aparece | Sugerida como nota | Mc 11:12-14 |
| 40 | Ensinos no Templo | GEO | Discurso do Monte das Oliveiras (Mt 24-25; Mc 13) dentro de um evento 'no Templo' | Incluído no campo location | Mt 24:3; Mc 13:3 |
| 40 | Ensinos no Templo | CTX | Textos genéricos | Textos específicos | Mc 12:13-34 |
| 41 | Última Ceia | ORD | Ceia pascal (Sinóticos) × véspera da Páscoa (Jo 13:1; 18:28; 19:14) | Sinalizar como debatido | Mc 14:12; Jo 13:1; 18:28 |
| 41 | Última Ceia | GEO | 'Cenáculo' = tradição, não texto | Rotulado | Mc 14:15 |
| 41 | Última Ceia | REF | Faltava Jo 13:31-17:26 (discursos de despedida), parte integral da Ceia | Acrescentado | Jo 13:31-17:26 |
| 42 | Getsêmani | COMP | 'Os Doze' no Getsêmani, mas Judas já havia saído (Jo 13:30) e chega depois com os guardas | 'Os Onze' + Pedro, Tiago, João (Mt 26:37) | Mt 26:36-37; Jo 13:30; 18:2-3 |
| 42 | Getsêmani | CTX | Textos genéricos | Guarda do Templo, coorte | Lc 22:52; Jo 18:3 |
| 43 | Julgamentos | COMP | Anás e Pedro (negações) ausentes de characters | Incluídos | Jo 18:13-27 |
| 43 | Julgamentos | CTX | Textos genéricos; títulos oficiais (prefeito, tetrarca) | Textos específicos | Lc 3:1; Jo 18:13 |
| 43 | Julgamentos | GEO | Pretório: palácio de Herodes × Antônia | Sinalizar | Jo 18:28; 19:13 |
| 44 | Crucificação | EXTRA | 'João' como o discípulo amado: tradição, não texto | Nome flexionado: 'discípulo a quem Jesus amava (tradicionalmente João)' | Jo 19:26 |
| 44 | Crucificação | COMP | 'Maria' ambíguo; faltavam outras mulheres, Simão de Cirene, malfeitores, centurião | Detalhado | Jo 19:25; Mc 15:21,40 |
| 44 | Crucificação | CTX | Textos pouco específicos | Contexto judaico e romano | Jo 19:19-31 |
| 44 | Crucificação | ORD | Hora terceira (Mc) × sexta (Jo) | Nota | Mc 15:25; Jo 19:14 |
| 45 | Sepultamento | CTX | approx_period incorreto: 'c. 27–30' e texto de 'ministério' (genérico) para sepultamento | Corrigido | Jo 19:38-42 |
| 45 | Sepultamento | COMP | Maria Madalena em characters, ausente em companions | Incluída (Mt 27:61) | Mt 27:61; Mc 15:47 |
| 46 | Túmulo vazio | COMP | 'Jesus (ressuscitado)' em companions sem a aparição estar no intervalo (Jo 20:1-10 não o narra) | Incluídas as aparições: Jo 20:11-18; Mt 28:9-10 | Jo 20:11-18; Mt 28:9-10 |
| 46 | Túmulo vazio | FALTA | Primeira aparição a Maria Madalena (Jo 20:11-18) | Acrescentada | Jo 20:11-18 |
| 46 | Túmulo vazio | CTX | Textos genéricos | Textos específicos | Mc 16:1-2 |
| 46 | Túmulo vazio | REF | Final longo de Marcos (16:9-20) textualmente disputado | Não utilizado | Mc 16:9-20 |
| 47 | Caminho de Emaús | GEO | Emaús: quatro candidatos | Marcar como debatido | Lc 24:13 |
| 47 | Caminho de Emaús | CTX | Textos genéricos | Textos específicos | Lc 24:21,27 |
| 47 | Caminho de Emaús | EXTRA | Identificação do 'outro discípulo' (não nomeado) | Mantido anônimo | Lc 24:18 |
| 48 | Aparições em Jerusalém | COMP | Tomé citado como presente na primeira aparição (Jo 20:19-23); ele só aparece em Jo 20:26-29 | Esclarecido em summary/companions | Jo 20:24-29 |
| 48 | Aparições em Jerusalém | COMP | 'Os Onze' na noite do domingo: Jo 20:19 diz 'discípulos' e Tomé estava ausente | 'Discípulos (Tomé ausente)' + 'Os Onze' na 2ª aparição | Jo 20:19,24,26 |
| 48 | Aparições em Jerusalém | CTX | Textos genéricos | Textos específicos | Lc 24:44 |
| 49 | Aparição na Galileia | ORD | Mt 28:16-20 antes de Jo 21 no arquivo; Jo 21:14 indica sequência anterior | Reordenar referências (Jo 21 antes de Mt 28) | Jo 21:14; Mt 28:16 |
| 49 | Aparição na Galileia | COMP | 'Discípulos' genérico: Jo 21:2 cita 7 discípulos; Mt 28:16 'os Onze' | Detalhado | Jo 21:2; Mt 28:16 |
| 49 | Aparição na Galileia | GEO | Dois lugares (mar e monte) em um pin | Nota; pin no lago | Jo 21:1; Mt 28:16 |
| 49 | Aparição na Galileia | CTX | Textos genéricos | Textos específicos | Jo 21:15-17 |
| 50 | Ascensão | GEO | Mesma coordenada do Getsêmani (31.7794, 35.2397) | Capela da Ascensão (31.7787, 35.2455), tradicional | At 1:12 |
| 50 | Ascensão | REF | At 1:9-12 fora dos quatro Evangelhos | Rotular como Atos, mantendo | At 1:9-12 |
| 50 | Ascensão | CTX | Betânia (Lc 24:50) × 'perto de Jerusalém' (At 1:12) | Nota de harmonização | Lc 24:50; At 1:12 |

Eventos sem nenhum problema listado: nenhum.

## 4. Eventos importantes que faltam (sugestões, sem inchar a lista)

| Sugestão | Referências | Onde entraria | Motivo |
|---|---|---|---|
| Escolha dos Doze | Mc 3:13-19; Lc 6:12-16; Mt 10:1-4 | Galileia, monte (antes do Sermão, entre eventos 23 e 24) | Essencial: o arquivo usa 'Os Doze' (eventos 38-42) sem nunca instituí-los; a regra 'Doze só após Mc 3/Lc 6' fica sem marco. |
| Morte de João Batista | Mc 6:14-29; Mt 14:1-12; Lc 3:19-20 | Maquero (tradição; Josefo, Ant. 18.119) — antes do evento 28 | Explica a retirada de Jesus (Mt 14:13) e introduz Antipas; mostra o domínio herodiano. |
| Pão da Vida (discurso em Cafarnaum) | Jo 6:22-71 | Cafarnaum, sinagoga (após evento 29) | Continuação do sinal dos pães; ponto de divisão entre discípulos (Jo 6:66). |
| Festa da Dedicação (Hanucá) | Jo 10:22-39 | Jerusalém, Pórtico de Salomão (após evento 35) | Única referência bíblica à Hanucá; contexto judaico forte (inverno, c. dez/29). |
| Unção em Betânia | Jo 12:1-8; Mt 26:6-13; Mc 14:3-9 | Betânia (entre eventos 37 e 38) | Seis dias antes da Páscoa; liga Lázaro à Paixão. |
| Negações de Pedro | Mt 26:69-75; Mc 14:66-72; Lc 22:54-62; Jo 18:15-27 | Jerusalém, pátio do sumo sacerdote (dentro do evento 43) | Pode ser fundido ao 43 como subponto; essencial para Jo 21:15-17. |
| Aparição a Maria Madalena | Jo 20:11-18; Mt 28:9-10 | Túmulo (já incorporada ao evento 46) | Sem evento separado necessário; resolvido no 46. |
| Visitação (Maria e Isabel) e nascimento de João | Lc 1:39-80 | Região montanhosa da Judeia (entre eventos 1 e 2) | Opcional: liga João Batista ao início; inclui o cântico de Maria (Magnificat). |

## 5. Estrutura / JSON

- 27 dos 50 eventos (ids 12-14, 19, 21-23, 25-33, 35-37, 40, 42, 43, 45-49) tinham jewish_context, historical_notes e approx_period idênticos e genéricos ('Ministério de Jesus entre o povo judeu…', 'c. 27–30 d.C.'), inclusive em eventos fora do ministério (sepultamento, ressurreição). **Ação:** Reescritos com texto específico por evento e período aproximado único.
- Pins repetidos: 10 grupos de eventos compartilham a mesma lat/lng (ex.: Templo = 4, 8, 15, 16, 34, 35, 38, 39, 40, 43; Cafarnaum = 14, 20, 21, 22, 23, 25; Belém = 2, 3, 5; Sepulcro = 44, 45, 46). No mapa os marcadores se sobrepõem. **Ação:** Nos eventos 2, 3, 24, 35 e 50 as coordenadas foram separadas; para os demais, recomendo cluster/offset no front-end (não alterei, pois o local real é o mesmo).
- Ids 1-50 sequenciais, sem duplicata, esquema uniforme (13 campos em todos os eventos). Nenhum campo faltando. **Ação:** Sem correção.
- 'region' e 'location' são texto livre com separadores ('Galileia / Decápolis', 'Belém / Jerusalém'), ruim para filtros. **Ação:** Sugestão: lista de regiões padronizada (Galileia, Judeia, Samaria, Pereia/Transjordânia, Decápolis, Tetrarquia de Filipe, Egito).
- 'characters' e 'companions' se sobrepõem sem regra clara (companions às vezes tem personagens que characters não tem e vice-versa). **Ação:** Alinhados nos eventos revisados; recomendo definir: characters = quem aparece; companions = quem acompanha Jesus fisicamente.
- Campo 'approx_period' misturava anos exatos e faixas; sem indicação de fonte/certeza. **Ação:** Adicionados 'certainty' e 'review_notes' opcionais e 'review_meta' (cronologia adotada).

## 6. Pontos debatidos (sinalizados nas `review_notes`)

| Ponto | Textos | Resumo do debate |
|---|---|---|
| Purificação do Templo (ev. 15 × 39) | Jo 2:13-22 × Mt 21:12-13; Mc 11:15-17; Lc 19:45-46 | Duas purificações (Agostinho, Calvino) ou uma só (contexto: 'quarenta e seis anos', Jo 2:20, vs 'covil de ladrões'). O arquivo mantém dois eventos, com títulos rotulados. |
| Nazaré: antes ou depois do Egito (ev. 7, 4) | Mt 2:19-23 × Lc 2:39-40 | Lucas não cita o Egito; Mateus sugere que a Judeia era o destino inicial. Harmonização: Nazaré já era a casa (Lc 1:26; 2:4). |
| Censo de Quirino (ev. 2) | Lc 2:1-7 × Mt 2:1; Josefo Ant. 18.1-2 | Quirino governou a Síria e fez o censo em 6 d.C., após a morte de Herodes (4 a.C.). Propostas: mandato anterior, tradução de 'prōtē' como 'antes de', ou imprecisão de Lucas. |
| Apresentação no Templo antes dos Magos (ev. 4-5) | Lc 2:22-38 × Mt 2:1-12 | Ordem usual: apresentação → Magos → Egito. O par de rolas (Lv 12:8) sugere pobreza antes dos presentes. Lucas pula o Egito. |
| Rejeição em Nazaré (ev. 18) | Lc 4:16-30 × Mt 13:53-58; Mc 6:1-6 | Uma ou duas visitas; Lucas coloca no início, Mt/Mc depois. |
| Chamado dos pescadores (ev. 12, 19) | Jo 1:35-51 × Mc 1:16-20 × Lc 5:1-11 | Primeiro encontro (Jo) × chamado definitivo (Mc/Mt); Lc 5 = mesmo evento ou complementar. |
| Sermão do Monte × Sermão da Planície (ev. 24) | Mt 5-7 × Lc 6:17-49 | Mesmo discurso adaptado ou dois discursos; Escolha dos Doze precede (Lc 6:12-16; Mc 3:13-19). |
| Transfiguração: qual monte (ev. 31) | Mt 17:1-8 | Tabor (tradição) × Hermon (proximidade de Cesareia de Filipe; Tabor era povoado no séc. I). |
| Caná, Emaús, Sicar etc. (ev. 13, 47, 17) | Jo 2:1; Lc 24:13; Jo 4:5 | Locais com identificação debatida; pins rotulados. |
| Jericó: sair ou entrar; um ou dois cegos (ev. 37) | Mt 20:29-34; Mc 10:46-52; Lc 18:35-43 | Mt cita dois cegos; Lc diz 'aproximando-se'; Mt/Mc 'saindo'. |
| Entrada triunfal, unção e figueira (ev. 38-39) | Jo 12:1-8; Mt 26:6-13; Mc 11:12-19 | Unção em Betânia antes (Jo) ou depois (Mt/Mc); purificação no dia da entrada (Mt/Lc) ou no dia seguinte (Mc). |
| Última Ceia: Páscoa ou véspera (ev. 41) | Mc 14:12 × Jo 13:1; 18:28; 19:14 | Calendário distinto, antecipação ou outra leitura de 'Páscoa'; ano 30 ou 33 d.C. |
| Julgamentos e Pretório (ev. 43) | Jo 18:13-19:16; Lc 23:6-12 | Sequência e local (Antônia × palácio de Herodes); só Lucas narra Antipas. |
| Hora da crucificação (ev. 44) | Mc 15:25 × Jo 19:14 | Terceira × sexta hora: contagens diferentes. |
| Túmulo vazio: anjos e mulheres (ev. 46) | Mt 28; Mc 16; Lc 24; Jo 20 | Número de mulheres e anjos difere; Mc 16:9-20 é textualmente disputado. |
| Ordem das aparições na Galileia (ev. 48-49) | Jo 20:26-29; Jo 21; Mt 28:16-20 | Tomé só na 2ª aparição; Jo 21 antes de Mt 28. |
| Ascensão: Betânia ou Monte das Oliveiras (ev. 50) | Lc 24:50-53 × At 1:9-12 | Harmonizável pela extensão do monte; 'e foi elevado ao céu' (Lc 24:51) é variante textual. |

## 7. Verificação

- Verificação automática de todas as citações (primeiro e último versículo de cada intervalo, via bible-api.com, texto WEB): **0 falhas** em 117 intervalos únicos. A adequação do conteúdo foi conferida manualmente contra o texto.
- `events.reviewed.json` validado como JSON (`python3 -m json.tool`), 50 eventos, ids 1-50 sem duplicata, esquema original preservado.

## 8. Limites desta revisão

- Datas e identificações de lugar são **aproximadas**; onde há debate, o campo `certainty` e `review_notes` explicitam.
- Fontes extra-bíblicas citadas (Josefo, Tácito, arqueologia) aparecem só como **contexto histórico**, nunca como texto bíblico.
- Um estudioso humano (pastor/teólogo) deve fazer a leitura final antes da publicação, sobretudo nos textos de interpretação (Mt 16:18-19, tipologias).
