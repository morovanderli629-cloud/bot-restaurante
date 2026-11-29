// server.js  (Node 18+)
import express from "express";

const app = express();
app.use(express.json());

const { VERIFY_TOKEN, WA_TOKEN, PHONE_NUMBER_ID, PORT = 3000 } = process.env;

// 1. Verificação do webhook (a Meta chama uma vez na configuração)
app.get("/webhook", (req, res) => {
  const ok =
    req.query["hub.mode"] === "subscribe" &&
    req.query["hub.verify_token"] === VERIFY_TOKEN;
  ok ? res.status(200).send(req.query["hub.challenge"]) : res.sendStatus(403);
});

// 2. Mensagens recebidas
app.post("/webhook", async (req, res) => {
  res.sendStatus(200); // responde logo para a Meta não reenviar

  const msg = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!msg || msg.type !== "text") return; // áudio e imagem ficam para depois

  const resposta = await responderCliente(msg.from, msg.text.body);
  await enviarMensagem(msg.from, resposta);
});

// 3. Envio de mensagem pela API da Meta
async function enviarMensagem(to, body) {
  await fetch(`https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WA_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      text: { body },
    }),
  });
}

// 4. Lógica da IA (próxima etapa). Por enquanto, resposta fixa.
async function responderCliente(from, texto) {
  return "Olá! Sou o assistente virtual do restaurante. Em breve vou montar seu pedido por aqui.";
}

// Rota de saúde (mantém o servidor acordado)
app.get("/health", (req, res) => res.send("ok"));

app.listen(PORT, () => console.log(`Webhook rodando na porta ${PORT}`));
