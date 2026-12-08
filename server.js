const express = require('express');
const bodyParser = require('body-parser');
 
const app = express();
app.use(bodyParser.json());
 
const PORT = process.env.PORT || 3000;
 
// Regulile afacerii Pizza Bella (aceleași ca în Landbot)
const PRETURI = { 'mica': 25, 'medie': 32, 'mare': 40 };
const TRANSPORT = 15;                // lei
const PRAG_TRANSPORT_GRATUIT = 80;   // lei
 
// Contextele scenariului de comandă
const CONTEXTE_COMANDA = ['comanda-pizza', 'comanda-cantitate', 'comanda-nume', 'comanda-telefon', 'comanda-adresa'];
 
// Reunește parametrii din contextele active și pe cei ai intenției curente
function parametri(body) {
const date = {};
(body.queryResult.outputContexts || []).forEach(ctx => Object.assign(date, ctx.parameters));
Object.assign(date, body.queryResult.parameters);
return date;
}
 
// Calculează subtotalul, transportul și totalul
function calculeaza(marime, cantitate) {
const subtotal = PRETURI[marime] * cantitate;
const transport = subtotal >= PRAG_TRANSPORT_GRATUIT ? 0 : TRANSPORT;
return { subtotal, transport, total: subtotal + transport };
}
 
app.post('/', (req, res) => {
const body = req.body;
const intentName = body.queryResult ? body.queryResult.intent.displayName : "Necunoscut";
const session = body.session;
console.log(`\n🔔 Intent primit: ${intentName}`);
 
// ----------------------------------------------------
// LOGICA 1: ÎNREGISTRAREA COMENZII
// ----------------------------------------------------
if (intentName === 'Comanda - Adresa') {
// pizza, mărimea, cantitatea, numele și telefonul au fost colectate în
// intențiile anterioare și se află în contextele active; adresa vine acum
const { pizza, marime, cantitate, nume, telefon, adresa } = parametri(body);
let fulfillmentText;
 
if (!Number.isInteger(cantitate) || cantitate < 1 || cantitate > 10) {
fulfillmentText = 'Putem prelua între 1 și 10 pizza. Comanda nu a fost înregistrată; scrie „meniu” și reia comanda.';
} else {
const { subtotal, transport, total } = calculeaza(marime, cantitate);
const nrComanda = 'PB-' + Date.now().toString().slice(-5);
 
console.log('***********************************');
console.log(`COMANDA ${nrComanda}: ${cantitate} x ${pizza} (${marime})`);
console.log('Nume:', nume, 'Telefon:', telefon, 'Adresa:', adresa);
console.log(`Subtotal: ${subtotal} lei, transport: ${transport} lei, total: ${total} lei`);
console.log('***********************************');
 
fulfillmentText = `Comanda ${nrComanda} a fost înregistrată: ${cantitate} × ${pizza} (${marime}). Total de plată: ${total} lei, transport inclus. O livrăm la adresa: ${adresa}. Poftă bună, ${nume}! 🍕\n\nDorești să revii la meniul principal sau să oferi feedback?`;
}
 
return res.json({
fulfillmentText: fulfillmentText,
outputContexts: [
{ name: `${session}/contexts/secondary-menu`, lifespanCount: 5 },
// închidem contextele comenzii, ca o comandă nouă să pornească de la zero
...CONTEXTE_COMANDA.map(c => ({ name: `${session}/contexts/${c}`, lifespanCount: 0 }))
]
});
}
 
// ----------------------------------------------------
// LOGICA 2: CALCULUL PREȚULUI
// ----------------------------------------------------
if (intentName === 'Calcul - Cantitate') {
const { marime, cantitate } = parametri(body);
 
// Regula afacerii: se comandă între 1 și 10 pizza
if (!Number.isInteger(cantitate) || cantitate < 1 || cantitate > 10) {
return res.json({
fulfillmentText: 'Putem prelua între 1 și 10 pizza. Câte pizza dorești?',
outputContexts: [
// rămânem la întrebarea despre cantitate și păstrăm mărimea
{ name: `${session}/contexts/calc-cantitate`, lifespanCount: 2, parameters: { marime } }
]
});
}
 
// Facem calculul
const { subtotal, transport, total } = calculeaza(marime, cantitate);
const textTransport = transport === 0 ? 'gratuit' : `${transport} lei`;
const mesaj = `${cantitate} × pizza ${marime} (${PRETURI[marime]} lei) = ${subtotal} lei. Transport: ${textTransport}. Total de plată: ${total} lei.\n\nDorești să revii la meniul principal sau să oferi feedback?`;
 
return res.json({
fulfillmentText: mesaj,
outputContexts: [
{ name: `${session}/contexts/secondary-menu`, lifespanCount: 5 },
// închidem ramura calculului
{ name: `${session}/contexts/calc-cantitate`, lifespanCount: 0 }
]
});
}
 
// Răspuns implicit
res.json({ fulfillmentText: 'Salut! Webhook-ul funcționează.' });
});
 
app.listen(PORT, () => {
console.log(`Serverul este live pe portul ${PORT}!`);
});
