const TutorApp = (() => {
  let currentProblem = null;
  let solvedCount = 0;
  let totalCount = 0;

  function randomDecimal(minDecimals, maxDecimals) {
    const decimals = Math.floor(Math.random() * (maxDecimals - minDecimals + 1)) + minDecimals;
    const divisor = Math.pow(10, decimals);
    return Math.round(Math.random() * 100 * divisor) / divisor;
  }

  function generateProblem() {
    const operations = ["+", "-", "×", "÷"];
    const op = operations[Math.floor(Math.random() * operations.length)];

    let a, b, answer;

    switch (op) {
      case "+":
        a = randomDecimal(1, 2);
        b = randomDecimal(1, 2);
        answer = round(a + b);
        break;
      case "-":
        a = randomDecimal(1, 2);
        b = randomDecimal(1, 2);
        if (b > a) [a, b] = [b, a];
        answer = round(a - b);
        break;
      case "×":
        a = randomDecimal(1, 2);
        b = randomDecimal(1, 2);
        answer = round(a * b);
        break;
      case "÷":
        b = randomDecimal(1, 2);
        if (b === 0) b = 0.5;
        const quotient = Math.floor(Math.random() * 20) + 1;
        a = round(quotient * b);
        answer = quotient;
        break;
    }

    currentProblem = { a, b, op, answer };
    return currentProblem;
  }

  function round(n) {
    return parseFloat(n.toFixed(6));
  }

  function formatNumber(n) {
    const s = n.toString();
    return s.replace(".", ",");
  }

  function formatProblem(problem) {
    return `${formatNumber(problem.a)} ${problem.op} ${formatNumber(problem.b)}`;
  }

  function parseUserInput(input) {
    const normalized = input.trim().replace(",", ".");
    const val = parseFloat(normalized);
    if (isNaN(val)) return null;
    return val;
  }

  async function handleSubmit(inputValue) {
    const userAnswer = parseUserInput(inputValue);
    if (userAnswer === null) {
      showResult("error", "Пожалуйста, введите число.", "");
      return;
    }

    if (!currentProblem) {
      showResult("error", "Сначала сгенерируйте задачу.", "");
      return;
    }

    if (!AITutor.hasApiKey()) {
      showResult("error", "API ключ не установлен. Нажмите «Настройки» и введите ключ OpenRouter.", "");
      return;
    }

    totalCount++;
    document.getElementById("submitBtn").disabled = true;
    document.getElementById("submitBtn").textContent = "Проверяю...";

    try {
      const problemStr = formatProblem(currentProblem);
      const result = await AITutor.checkAnswer(problemStr, inputValue);

      if (result.correct) {
        solvedCount++;
        showResult("correct", "✅ Верно! " + (result.explanation || "Молодец!"), "");
      } else {
        const correctAns = result.correctAnswer
          ? `Правильный ответ: ${result.correctAnswer}`
          : "";
        showResult("incorrect", "❌ Ошибка", correctAns + "\n\n" + (result.explanation || ""));
      }
    } catch (err) {
      showResult("error", "Ошибка", err.message);
    } finally {
      document.getElementById("submitBtn").disabled = false;
      document.getElementById("submitBtn").textContent = "Проверить";
      updateStats();
    }
  }

  function showResult(type, title, message) {
    const el = document.getElementById("result");
    el.className = "result " + type;
    el.querySelector(".result-title").textContent = title;
    el.querySelector(".result-text").textContent = message;
    el.style.display = "block";
  }

  function updateStats() {
    document.getElementById("stats").textContent =
      `Решено: ${solvedCount}/${totalCount}`;
  }

  function displayProblem(problem) {
    document.getElementById("problem").textContent = formatProblem(problem) + " = ?";
    document.getElementById("answerInput").value = "";
    document.getElementById("result").style.display = "none";
    document.getElementById("answerInput").focus();
  }

  function newProblem() {
    const problem = generateProblem();
    displayProblem(problem);
    document.getElementById("hintBox").style.display = "none";
  }

  function getHint(problem) {
    const rules = {
      "+": "Сложение десятичных дробей:\n1. Запиши дроби столбиком — запятая под запятой.\n2. Если нужно, добавь нули справа, чтобы уравнять количество знаков.\n3. Сложи как обычные числа, не обращая внимания на запятые.\n4. В результате поставь запятую под запятыми.",
      "-": "Вычитание десятичных дробей:\n1. Запиши дроби столбиком — запятая под запятой.\n2. Если нужно, добавь нули справа, чтобы уравнять количество знаков.\n3. Вычти как обычные числа, не обращая внимания на запятые.\n4. В результате поставь запятую под запятыми.",
      "×": "Умножение десятичных дробей:\n1. Выполни умножение, не обращая внимания на запятые (как целые числа).\n2. Посчитай, сколько всего знаков после запятых в обоих множителях вместе.\n3. В произведении отсчитай справа столько же знаков и поставь запятую.\n4. Если знаков не хватает — добавь нули слева.",
      "÷": "Деление на десятичную дробь:\n1. Перенеси запятую в делителе вправо так, чтобы делитель стал целым числом.\n2. На столько же знаков перенеси запятую в делимом (добавь нули, если нужно).\n3. Выполни деление на целое число.\n4. Запятую в частном поставь на то же место, где она стоит в делимом."
    };
    return rules[problem.op] || "";
  }

  function showHint() {
    if (!currentProblem) {
      showResult("error", "Сначала создайте задачу.", "");
      return;
    }
    const hint = getHint(currentProblem);
    document.getElementById("hintText").textContent = hint;
    document.getElementById("hintBox").style.display = "block";
  }

  function openSettings() {
    document.getElementById("settingsModal").style.display = "flex";
    document.getElementById("apiKeyInput").value = AITutor.getApiKey();
  }

  function closeSettings() {
    document.getElementById("settingsModal").style.display = "none";
  }

  function saveSettings() {
    const key = document.getElementById("apiKeyInput").value.trim();
    if (key) {
      AITutor.setApiKey(key);
      closeSettings();
    } else {
      alert("Введите ключ OpenRouter API.");
    }
  }

  function init() {
    document.getElementById("newProblemBtn").addEventListener("click", newProblem);
    document.getElementById("submitBtn").addEventListener("click", () => {
      const input = document.getElementById("answerInput").value;
      handleSubmit(input);
    });
    document.getElementById("answerInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const input = document.getElementById("answerInput").value;
        handleSubmit(input);
      }
    });
    document.getElementById("hintBtn").addEventListener("click", showHint);
    document.getElementById("settingsBtn").addEventListener("click", openSettings);
    document.getElementById("settingsSave").addEventListener("click", saveSettings);
    document.getElementById("settingsCancel").addEventListener("click", closeSettings);

    if (AITutor.hasApiKey()) {
      newProblem();
    } else {
      document.getElementById("problem").textContent = "Для начала работы введите API ключ OpenRouter";
      openSettings();
    }

    updateStats();
  }

  init();

  return { generateProblem, newProblem };
})();
