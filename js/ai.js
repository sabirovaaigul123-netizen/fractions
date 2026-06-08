const AITutor = (() => {
  const MODEL = "openai/gpt-oss-120b:free";
  const API_URL = "https://openrouter.ai/api/v1/chat/completions";

  let apiKey = localStorage.getItem("openrouter_api_key") || "";

  function setApiKey(key) {
    apiKey = key.trim();
    localStorage.setItem("openrouter_api_key", apiKey);
  }

  function getApiKey() {
    return apiKey;
  }

  function hasApiKey() {
    return apiKey.length > 0;
  }

  async function checkAnswer(problem, userAnswer) {
    if (!apiKey) {
      throw new Error("API ключ не установлен. Нажмите «Настройки» и введите ключ.");
    }

    const prompt = buildPrompt(problem, userAnswer);

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
        reasoning: { enabled: true },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Ошибка API (${response.status}): ${err}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (e) {
        throw new Error("Не удалось разобрать ответ AI");
      }
    }

    throw new Error("AI вернул ответ в неожиданном формате");
  }

  function buildPrompt(problem, userAnswer) {
    return `Ты — тьютор по математике, помогаешь ученикам с арифметикой десятичных дробей.

Задача: ${problem}
Ответ ученика: ${userAnswer}

Проверь ответ. Если правильный — кратко похвали. Если неправильный — объясни ошибку и покажи пошаговое верное решение.

Ответь строго в JSON формате (без markdown, без пояснений — только JSON):
{
  "correct": true/false,
  "correctAnswer": "правильный ответ",
  "explanation": "подробное объяснение на русском"
}`;
  }

  return { setApiKey, getApiKey, hasApiKey, checkAnswer };
})();
