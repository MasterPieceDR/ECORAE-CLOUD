// Prepara el flujo de Chispa y la credencial de Gemini antes de arrancar n8n.
// La clave llega por la variable GEMINI_API_KEY (ECS la inyecta desde Secrets Manager); nunca se escribe en el repo.
const fs = require('fs');
const clave = process.env.GEMINI_API_KEY || '';
if (!clave) { console.error('Falta GEMINI_API_KEY'); process.exit(1); }
const flujo = JSON.parse(fs.readFileSync('/importar/bot_ecoraee.json', 'utf8'));
flujo.id = 'botEcoraeeChispa1';
flujo.active = false;
for (const n of flujo.nodes) {
  if (n.type === '@n8n/n8n-nodes-langchain.lmChatGoogleGemini') {
    n.credentials = { googlePalmApi: { id: 'geminiEcoraee01', name: 'Gemini EcoRAEE' } };
  }
}
fs.writeFileSync('/tmp/flujo.json', JSON.stringify(flujo));
fs.writeFileSync('/tmp/credencial.json', JSON.stringify([{
  id: 'geminiEcoraee01', name: 'Gemini EcoRAEE', type: 'googlePalmApi',
  data: { host: 'https://generativelanguage.googleapis.com', apiKey: clave },
}]), { mode: 0o600 });
