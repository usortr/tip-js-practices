import { createApiClient } from "./src/api-client.js";
import { createTaskApi } from "./src/task-api.js";

const api = createTaskApi(createApiClient({ baseUrl: "http://127.0.0.1:5505/api" }));

try {
  const result = await api.getTasks({ completed: false, priority: "high" });
  console.log("ID задач:", result.tasks.map(t => t.id));
  console.log("Meta total:", result.meta.total);
} catch (err) {
  console.error(err);
}