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

function searchTerm(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

async function filterPeople(people, { userId, degree, location, company }) {
  const locationTerm = searchTerm(location);
  const companyTerm = searchTerm(company);
  const degrees = (typeof degree === "string" ? [degree] : Array.isArray(degree) ? degree : [])
    .filter((value) => ["1", "2", "3"].includes(value));

  const direct = new Set();
  const second = new Set();
  if (degrees.length) {
    const connections = (await readData("connections.json")).filter(({ status }) => status === "accepted");
    for (const { senderId, receiverId } of connections) {
      if (senderId === userId) direct.add(receiverId);
      if (receiverId === userId) direct.add(senderId);
    }
    for (const { senderId, receiverId } of connections) {
      if (direct.has(senderId)) second.add(receiverId);
      if (direct.has(receiverId)) second.add(senderId);
    }
  }

  return people.filter((person) => {
    if (locationTerm && !searchTerm(person.location).includes(locationTerm)) return false;
    if (companyTerm && !(person.experience ?? []).some((item) => !item.endDate && searchTerm(item.company).includes(companyTerm))) return false;
    if (!degrees.length) return true;
    if (person.id === userId) return false;
    if (direct.has(person.id)) return degrees.includes("1");
    return degrees.includes(second.has(person.id) ? "2" : "3");
  });
}

export async function searchRecords(query, type, limit, filters = {}) {
  const terms = typeof query === "string" ? query.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
  if (type && !Object.hasOwn(sources, type)) {
    throw Object.assign(new Error("Unknown search type."), { status: 400 });
  }
  const hasPeopleFilters = type === "people" && (filters.degree || searchTerm(filters.location) || searchTerm(filters.company));
  if (!terms.length && !hasPeopleFilters) return [];

  const types = type ? [type] : Object.keys(sources);
  const results = await Promise.all(types.map(async (category) => {
    const { file, format } = sources[category];
    const rows = await readData(file);
    const records = hasPeopleFilters ? await filterPeople(rows, filters) : rows;
    return records.map(format).filter((record) => {
      const text = `${record.title ?? ""} ${record.subtitle}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    }).map((record) => ({ ...record, type: category }));
  }));
  return results.flat().slice(0, limit);
}
