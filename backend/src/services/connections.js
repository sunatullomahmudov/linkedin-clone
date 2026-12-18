import { randomUUID } from "node:crypto";
import { readData, updateData } from "../utils/db.js";

const connectionsFile = "connections.json";

function connectionError(status, message) {
  return Object.assign(new Error(message), { status });
}

function includesUser(connection, userId) {
  return connection.senderId === userId || connection.receiverId === userId;
}

export async function listConnections(userId) {
  const connections = await readData(connectionsFile);
  return connections.filter((connection) =>
    connection.status === "accepted" && includesUser(connection, userId),
  );
}

export async function listRequests(userId, direction) {
  const connections = await readData(connectionsFile);
  const field = direction === "sent" ? "senderId" : "receiverId";
  return connections.filter((connection) =>
    connection.status === "pending" && connection[field] === userId,
  );
}

export async function sendRequest(senderId, receiverId) {
  if (senderId === receiverId) throw connectionError(400, "You cannot connect with yourself.");

  const users = await readData("users.json");
  if (!users.some((user) => user.id === receiverId)) {
    throw connectionError(404, "User not found.");
  }

  return updateData(connectionsFile, (connections) => {
    const existing = connections.some((connection) =>
      connection.status !== "declined" &&
      includesUser(connection, senderId) &&
      includesUser(connection, receiverId),
    );
    if (existing) throw connectionError(409, "A connection or request already exists.");

    const connection = {
      id: randomUUID(), senderId, receiverId, status: "pending",
      createdAt: new Date().toISOString(),
    };
    connections.push(connection);
    return connection;
  });
}

export function respondToRequest(id, userId, status) {
  return updateData(connectionsFile, (connections) => {
    const connection = connections.find((item) => item.id === id);
    if (!connection || !includesUser(connection, userId)) {
      throw connectionError(404, "Connection request not found.");
    }
    if (connection.receiverId !== userId) {
      throw connectionError(403, "Only the recipient can respond to this request.");
    }
    if (connection.status !== "pending") {
      throw connectionError(409, "This request is no longer pending.");
    }

    connection.status = status;
    return connection;
  });
}

export function removeConnection(id, userId) {
  return updateData(connectionsFile, (connections) => {
    const index = connections.findIndex((item) => item.id === id && includesUser(item, userId));
    if (index === -1) throw connectionError(404, "Connection not found.");

    const connection = connections[index];
    if (connection.status === "pending" && connection.senderId !== userId) {
      throw connectionError(403, "Only the sender can cancel this request.");
    }

    connections.splice(index, 1);
  });
}
