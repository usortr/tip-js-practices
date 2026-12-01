import { createApiClient, ApiError } from "./src/api-client.js";
import { createTaskApi } from "./src/task-api.js";

const api = createTaskApi(createApiClient({ baseUrl: "http://127.0.0.1:5505/api" }));

try {
  await api.getTaskById(999);
} catch (error) {
  if (error instanceof ApiError) {
    console.log("Kind:", error.kind);
    console.log("Status:", error.status);
    console.log("Message:", error.message);
  } else {
    console.error("Unexpected:", error);
  }
}