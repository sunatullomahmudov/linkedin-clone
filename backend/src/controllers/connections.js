import {
  listConnections,
  listRequests,
  removeConnection,
  respondToRequest,
  sendRequest,
} from "../services/connections.js";

export async function getConnections(request, response) {
  response.json(await listConnections(request.user.id));
}

export async function getRequests(request, response) {
  response.json(await listRequests(request.user.id, "received"));
}

export async function getSentRequests(request, response) {
  response.json(await listRequests(request.user.id, "sent"));
}

export async function createRequest(request, response) {
  const connection = await sendRequest(request.user.id, request.params.userId);
  response.status(201).json(connection);
}

export async function acceptRequest(request, response) {
  const connection = await respondToRequest(request.params.id, request.user.id, "accepted");
  response.json(connection);
}

export async function declineRequest(request, response) {
  const connection = await respondToRequest(request.params.id, request.user.id, "declined");
  response.json(connection);
}

export async function deleteConnection(request, response) {
  await removeConnection(request.params.id, request.user.id);
  response.status(204).end();
}
