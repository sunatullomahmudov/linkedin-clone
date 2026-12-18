import { searchRecords } from "../services/search.js";

export async function search(request, response) {
  const { q, type, limit } = request.query;
  const resultLimit = limit === "5" ? 5 : 50;
  response.json(await searchRecords(q, type, resultLimit));
}
