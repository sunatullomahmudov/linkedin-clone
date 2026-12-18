import type { PersonSummary } from "@/components/network/Person";

export const reactionTypes = ["like", "celebrate", "support", "love", "insightful", "funny"] as const;
export type Reaction = typeof reactionTypes[number];

export type Comment = {
  id: string;
  author: PersonSummary | null;
  text: string;
  parentId: string | null;
};

export type Post = {
  id: string;
  authorId: string;
  author: PersonSummary | null;
  text: string;
  imageUrl: string;
  hashtags: string[];
  createdAt: string;
  repostId: string | null;
  original: Post | null;
  isSaved: boolean;
  myReaction: Reaction | null;
  reactionCounts: Record<Reaction, number>;
  comments: Comment[];
};

export type PostPage = { posts: Post[]; page: number; hasMore: boolean };
