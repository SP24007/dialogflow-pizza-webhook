const express = require('express');
const bodyParser = require('body-parser');
 
const app = express();
app.use(bodyParser.json());
 
const PORT = process.env.PORT || 3000;
 
// Regulile afacerii Pizza Bella (aceleași ca în Landbot)
const PRETURI = { 'mica': 25, 'medie': 32, 'mare': 40 };
const TRANSPORT = 15;                // lei
const PRAG_TRANSPORT_GRATUIT = 80;   // lei
 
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
 
// Aici ascultăm cererile de la Dialogflow
app.post('/', (req, res) => {
const body = req.body;
const intentName = body.queryResult ? body.queryResult.intent.displayName : "Necunoscut";
const session = body.session;
console.log("Intent primit:", intentName);
 
// --- LOGICA PENTRU CALCULUL PREȚULUI ---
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
 
// --- RĂSPUNS IMPLICIT ---
res.json({ fulfillmentText: 'Salut! Serverul merge, dar nu am recunoscut comanda.' });
});
 
app.listen(PORT, () => {
console.log(`Serverul a pornit pe portul ${PORT}. Aștept comenzi...`);
});
