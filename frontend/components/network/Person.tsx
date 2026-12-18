import Image from "next/image";
import Link from "next/link";
import { apiUrl } from "@/lib/api";

export type PersonSummary = {
  id: string;
  firstName: string;
  lastName: string;
  headline: string;
  avatarUrl: string;
};

export function imageUrl(url: string) {
  return url.startsWith("/uploads/") ? `${apiUrl.replace(/\/api\/?$/, "")}${url}` : url;
}

export default function Person({ person }: { person: PersonSummary }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-[#ebf3fc] font-semibold text-[#004182]">
        {person.avatarUrl ? (
          <Image src={imageUrl(person.avatarUrl)} alt="" fill unoptimized className="object-cover" />
        ) : (
          <span aria-hidden="true">{person.firstName[0]}{person.lastName[0]}</span>
        )}
      </div>
      <div className="min-w-0">
        <Link href={`/profile/${person.id}`} className="font-semibold break-words hover:underline">{person.firstName} {person.lastName}</Link>
        {person.headline && <p className="break-words text-sm text-[#525866]">{person.headline}</p>}
      </div>
    </div>
  );
}
