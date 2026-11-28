import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const company = JSON.parse(readFileSync(join(root, "data/company.json"), "utf8"));
const eventsFile = JSON.parse(readFileSync(join(root, "data/events.json"), "utf8"));
const pt = JSON.parse(readFileSync(join(root, "locales/pt-BR.json"), "utf8"));
const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));
const problems = [];

const order = [
  "peter",
  "andrew",
  "james",
  "john",
  "philip",
  "nathanael",
  "matthew",
  "thomas",
  "james-alphaeus",
  "thaddaeus",
  "simon-zealot",
  "judas",
];
const callEvents = {
  peter: 13,
  andrew: 13,
  james: 20,
  john: 20,
  philip: 13,
  nathanael: 13,
  matthew: 24,
  thomas: 25,
  "james-alphaeus": 25,
  thaddaeus: 25,
  "simon-zealot": 25,
  judas: 25,
};

if (company.apostles.map((apostle) => apostle.id).join() !== order.join()) {
  problems.push("a ordem dos doze no painel não é a das listas");
}
for (const apostle of company.apostles) {
  if (apostle.callEvent !== callEvents[apostle.id]) {
    problems.push(`${apostle.id}: chamado esperado ${callEvents[apostle.id]}, veio ${apostle.callEvent}`);
  }
  if (!apostle.namedEvents.includes(25)) problems.push(`${apostle.id}: a escolha dos Doze não o nomeia`);
  if (apostle.namedEvents.some((id) => id < apostle.callEvent || id < 1 || id > 58)) {
    problems.push(`${apostle.id}: nomeado antes do chamado ou fora de 1..58`);
  }
}
const john = company.apostles.find((apostle) => apostle.id === "john");
if (john.namedEvents.includes(13)) problems.push("João não pode ser nomeado em Jo 1");
for (const id of ["nathanael", "matthew", "thaddaeus"]) {
  const apostle = company.apostles.find((item) => item.id === id);
  if (apostle.nameNote !== id) problems.push(`${id}: falta a nota de identificação`);
}

if (company.josephLastEvent !== 9) problems.push("José deve deixar o painel depois do acontecimento 9");
if (company.josephPresent.includes(6) || Math.max(...company.josephPresent) !== 9) {
  problems.push("José presente inclui a visita dos magos ou passa do templo");
}
if (!company.josephUnnamedEvents.includes(6)) problems.push("a visita dos magos deve marcar José como não nomeado");
for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9, 14, 15, 51]) {
  if (!company.maryPresent.includes(id)) problems.push(`Maria ausente do acontecimento ${id}`);
}
if (company.judasWithdrawnAfter !== 47) problems.push("Judas sai depois da ceia");
if (company.belovedEvents.join() !== "51,53") problems.push("o discípulo amado está fora da cruz e do túmulo");
for (const id of [13, 21, 35, 45]) {
  if (company.groupEvents.includes(id)) problems.push(`acontecimento ${id} não é um grupo genérico de discípulos`);
}

const ui = [
  "companionsTitle",
  "companionsTitleScene",
  "companyTitle",
  "notYet",
  "calledQuiet",
  "namedHere",
  "inGroup",
  "withdrawn",
  "presentHere",
  "josephUnnamed",
  "josephAfter",
  "josephMagi",
  "unnamedDisciple",
  "groupNote",
  "judasNote",
  "thomasNote",
  "notClaimedPresent",
  "readingGuideTitle",
  "placeChip",
  "peopleChip",
  "beforeChip",
  "beforeNone",
  "imagePending",
  "minimapLabel",
  "tabPhase",
  "tabCompany",
  "phaseLabel",
  "seenCount",
  "reset",
  "resetTitle",
  "resetBody",
  "resetConfirm",
  "cancel",
  "legendDone",
  "legendCurrent",
  "legendFuture",
  "studyNotes",
];
for (const key of ui) {
  if (typeof pt[key] !== "string" || pt[key].trim() === "") problems.push(`pt-BR sem ${key}`);
  if (typeof en[key] !== "string" || en[key].trim() === "") problems.push(`en sem ${key}`);
}
if (!Array.isArray(pt.readingGuide) || pt.readingGuide.length < 4) problems.push("guia de leitura curto");
if (!Array.isArray(en.readingGuide) || en.readingGuide.length !== pt.readingGuide.length) {
  problems.push("guia de leitura sem par em inglês");
}

const people = ["mary", "joseph", "gabriel", "angel", "beloved", ...order];
for (const id of people) {
  if (!pt.people?.[id] || !en.people?.[id]) problems.push(`nome ausente: ${id}`);
}
for (const id of ["nathanael", "matthew", "thaddaeus", "beloved"]) {
  if (!pt.peopleNotes?.[id] || !en.peopleNotes?.[id]) problems.push(`nota de nome ausente: ${id}`);
}
for (let id = 1; id <= 58; id += 1) {
  const key = String(id);
  if (!pt.sceneNotes?.[key] || !en.sceneNotes?.[key]) problems.push(`cena sem frase: ${id}`);
}
for (const id of company.angelEvents) {
  const key = String(id);
  if (!pt.angelNotes?.[key] || !en.angelNotes?.[key]) problems.push(`anjo sem nota: ${id}`);
}

const byId = Object.fromEntries(eventsFile.events.map((event) => [event.id, event]));
if (byId[6].companions.includes("José") || byId[6].characters.includes("José")) {
  problems.push("acontecimento 6 ainda lista José na visita dos magos");
}
if (byId[21].companions.some((name) => ["Pedro", "André", "Tiago", "João"].includes(name))) {
  problems.push("acontecimento 21 lista os quatro como se a sinagoga os nomeasse");
}
if (byId[23].companions.includes("Discípulos")) problems.push("acontecimento 23 lista discípulos sem o texto");
if (byId[37].companions.includes("Discípulos")) problems.push("acontecimento 37 lista discípulos dentro da casa");
if (byId[45].companions.includes("Os Doze")) problems.push("acontecimento 45 lista os Doze como se o trecho os nomeasse");

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}

console.log("ok: companhia derivada dos trechos citados");
