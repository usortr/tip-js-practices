import { validateTaskDraft } from "./src/form-validation.js";

const draft1 = { id: "20", priority: "high", title: "  Изучить  localStorage  " };
// Передаем [] как список существующих задач (так как мы создаем новую)
console.log("Тест 1:", JSON.stringify(validateTaskDraft(draft1, []))); 

const draft2 = { id: "20", priority: "high", title: "   " };
console.log("Тест 2:", JSON.stringify(validateTaskDraft(draft2, []))); 