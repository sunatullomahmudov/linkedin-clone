import * as posts from "../services/posts.js";

export const list = async (req, res) => res.json(await posts.listPosts(req.user.id, req.query));
export const get = async (req, res) => res.json(await posts.getPost(req.params.id, req.user.id));
export const create = async (req, res) => res.status(201).json(await posts.createPost(req.user.id, req.body));
export const edit = async (req, res) => res.json(await posts.editPost(req.params.id, req.user.id, req.body));
export const react = async (req, res) => res.json(await posts.reactToPost(req.params.id, req.user.id, req.body?.type));
export const comment = async (req, res) => res.status(201).json(await posts.addComment(req.params.id, req.user.id, req.body));
export const bookmark = async (req, res) => res.json(await posts.toggleBookmark(req.params.id, req.user.id));
export const vote = async (req, res) => res.json(await posts.voteOnPoll(req.params.id, req.user.id, req.body?.optionId));

export async function remove(req, res) {
  await posts.removePost(req.params.id, req.user.id);
  res.status(204).end();
}
