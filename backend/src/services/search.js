import { readData } from "../utils/db.js";

const sources = {
  people: {
    file: "users.json",
    format: (user) => ({ id: user.id, title: [user.firstName, user.lastName].filter(Boolean).join(" "), subtitle: [user.headline, user.location].filter(Boolean).join(" · "), avatarUrl: user.avatarUrl }),
  },
  posts: {
    file: "posts.json",
    format: (post) => ({ id: post.id, title: post.text || post.content || "", subtitle: "", authorId: post.authorId }),
  },
  jobs: {
    file: "jobs.json",
    format: (job) => ({ id: job.id, title: job.title, subtitle: [job.location, job.type, job.description].filter(Boolean).join(" · ") }),
  },
  companies: {
    file: "companies.json",
    format: (company) => ({ id: company.id, title: company.name, subtitle: [company.industry, company.location].filter(Boolean).join(" · "), avatarUrl: company.logoUrl }),
  },
};

export async function searchRecords(query, type, limit) {
  const terms = typeof query === "string" ? query.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
  if (type && !Object.hasOwn(sources, type)) {
    throw Object.assign(new Error("Unknown search type."), { status: 400 });
  }
  if (!terms.length) return [];

  const types = type ? [type] : Object.keys(sources);
  const results = await Promise.all(types.map(async (category) => {
    const { file, format } = sources[category];
    const records = await readData(file);
    return records.map(format).filter((record) => {
      const text = `${record.title ?? ""} ${record.subtitle}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    }).map((record) => ({ ...record, type: category }));
  }));
  return results.flat().slice(0, limit);
}
