# DukaanVaani

A voice-first shop assistant for small grocery shopkeepers (Telugu, Hindi, English).

## Run

    docker compose up --build

Open http://localhost:8080. No API keys are needed.

## Try these

| Language | Say or type |
|---|---|
| English | I sold five rice packets for 250 rupees |
| Hindi | पांच चावल पैकेट 250 रुपये में बेचे |
| Telugu | ఐదు బియ్యం ప్యాకెట్లు 250 రూపాయలకు అమ్మాను |
| Mixed | Do rice packet becha, 100 rupees |

Then say "yes". Also try: "What are today's total sales?", "How much rice is left?",
"Add 20 rice packets to stock", "Undo the last sale".

## Products and language

16 grocery products are preloaded. First use shows three large language buttons. Replies follow
the script that is heard or typed. The picker returns after two sentences are not understood.
The phone cannot reliably detect a spoken language by itself, so listening uses the selected one.

## How it works

1. The browser's Web Speech API turns speech into text.
2. `parser.js` uses rules to find the intent, product, quantity and amount.
3. `app.js` confirms, saves to browser storage and speaks the reply.

## Limits

- Voice input works best in Chrome, needs microphone permission and may need internet.
  Typing works everywhere.
- Spoken Telugu or Hindi replies depend on voices installed on the device.
- Command understanding is rule-based and covers common phrases and numbers only.
- Data stays in one browser on one device.
