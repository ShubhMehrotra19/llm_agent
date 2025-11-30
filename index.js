import OpenAI from "openai";
import readlineSync from "readline-sync";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

const client = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

// Tools
function getWeatherDetails(city = "") {
  const c = city.toLowerCase();
  if (c === "patiala") return "15°C";
  if (c === "mohali") return "12°C";
  if (c === "bangalore") return "13°C";
  if (c === "chandigarh") return "16°C";
  if (c === "delhi") return "9°C";

  return "Unknown city";
}

const tools = { getWeatherDetails };

const SYSTEM_PROMPT = `
You are an AI Assistant with START, PLAN, ACTION, OBSERVATION, and OUTPUT states.
Always respond ONLY in JSON.

Strict output schema:
- For planning:
  {"type": "plan", "plan": "<thinking>"}

- For tool calls:
  {"type": "action", "function": "<tool_name>", "input": "<value>"}

- For final output:
  {"type": "output", "output": "<answer>"}

Example:
START
{"type":"user","user":"What is the sum of weather of Patiala and Mohali?"}
{"type":"plan","plan":"I must call getWeatherDetails for both cities."}
{"type":"action","function":"getWeatherDetails","input":"Patiala"}
{"type":"observation","observation":"15°C"}
{"type":"plan","plan":"Now call getWeatherDetails for Mohali."}
{"type":"action","function":"getWeatherDetails","input":"Mohali"}
{"type":"observation","observation":"12°C"}
{"type":"output","output":"The sum is 27°C."}
`;

const messages = [{ role: "system", content: SYSTEM_PROMPT }];

while (true) {
  const query = readlineSync.question(">> ");
  const userMsg = { type: "user", user: query };
  messages.push({ role: "user", content: JSON.stringify(userMsg) });

  while (true) {
    const chat = await client.chat.completions.create({
      model: "gpt-4o",
      messages,
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(chat.choices[0].message.content);
    messages.push({ role: "assistant", content: JSON.stringify(result) });

    if (result.type === "output") {
      console.log("🤖 :", result.output);
      break;
    }

    if (result.type === "action") {
      const fn = tools[result.function];
      const obs = fn(result.input);
      const obsMessage = { type: "observation", observation: obs };
      messages.push({
        role: "assistant",
        content: JSON.stringify(obsMessage),
      });
    }
  }
}
