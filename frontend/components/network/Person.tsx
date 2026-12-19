import Link from "next/link";
import Avatar from "@/components/Avatar";

export { imageUrl } from "@/components/Avatar";

export type PersonSummary = {
  id: string;
  firstName: string;
  lastName: string;
  headline: string;
  avatarUrl: string;
};

export default function Person({ person }: { person: PersonSummary }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar person={person} />
      <div className="min-w-0">
        <Link href={`/profile/${person.id}`} className="font-semibold break-words hover:underline">{person.firstName} {person.lastName}</Link>
        {person.headline && <p className="break-words text-sm text-[#525866]">{person.headline}</p>}
      </div>
    </div>
  );
}
