import {
  listConnections,
  listRequests,
  removeConnection,
  respondToRequest,
  sendRequest,
} from "../services/connections.js";

import { createNotification } from "../utils/createNotification.js";
import { readData } from "../utils/db.js";
import { personSummary } from "../services/social.js";

async function withPeople(connections, userId) {
  const users = await readData("users.json");
  const byId = new Map(users.map((user) => [user.id, user]));
  return connections.flatMap((connection) => {
    const otherId = connection.senderId === userId ? connection.receiverId : connection.senderId;
    const person = byId.get(otherId);
    return person ? [{ ...connection, person: personSummary(person) }] : [];
  });
}

export async function getConnections(request, response) {
  response.json(await withPeople(await listConnections(request.user.id), request.user.id));
}

export async function getRequests(request, response) {
  response.json(await withPeople(await listRequests(request.user.id, "received"), request.user.id));
}

export async function getSentRequests(request, response) {
  response.json(await withPeople(await listRequests(request.user.id, "sent"), request.user.id));
}

export async function createRequest(request, response) {
  const connection = await sendRequest(request.user.id, request.params.userId);
  await createNotification(connection.receiverId, "connection_request", request.user.id, connection.id);
  response.status(201).json(connection);
}

export async function acceptRequest(request, response) {
  const connection = await respondToRequest(request.params.id, request.user.id, "accepted");
  await createNotification(connection.senderId, "connection_accepted", request.user.id, connection.id);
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
