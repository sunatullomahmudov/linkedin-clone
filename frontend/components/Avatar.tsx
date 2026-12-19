import Image from "next/image";
import { apiUrl } from "@/lib/api";

type Person = {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
};

export function imageUrl(url: string) {
  return url.startsWith("/uploads/") ? `${apiUrl.replace(/\/api\/?$/, "")}${url}` : url;
}

const hairStyles = [
  "M20 31C16 13 29 11 37 14C46 14 49 23 44 33L41 24C38 25 30 25 26 21L23 34Z",
  "M20 38C13 34 13 18 22 15C25 10 39 9 44 15C50 20 50 33 44 39L41 24L22 26Z",
  "M18 27C16 18 22 12 27 12C29 8 37 9 39 13C49 12 50 22 45 29L42 22L22 25Z",
  "M19 28C16 16 28 9 39 13C46 14 48 21 45 30L40 20C36 27 28 22 22 30Z",
];
const skinTones = ["#E9B18B", "#AD6D52", "#D18D63", "#80503E"];
const hairColors = ["#28212C", "#54402E", "#31374A", "#6E382D"];

export default function Avatar({ person, size = 48 }: { person: Person; size?: number }) {
  const className = "shrink-0 rounded-full border border-[#E2E6EC] object-cover";
  if (person.avatarUrl) {
    return <Image src={imageUrl(person.avatarUrl)} width={size} height={size} unoptimized alt=""
      className={className} style={{ width: size, height: size }} />;
  }

  const seed = Array.from(person.id).reduce((value, character) => (Math.imul(value, 31) + character.charCodeAt(0)) >>> 0, 0);
  const hue = seed % 360;
  const clothes = (hue + 90 + (seed >>> 16) % 150) % 360;
  const skin = skinTones[(seed >>> 4) % skinTones.length];
  const hair = hairColors[(seed >>> 12) % hairColors.length];

  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64" className={className}>
    <rect width="64" height="64" fill={`hsl(${hue} 57% 87%)`} />
    <circle cx={14 + (seed >>> 9) % 37} cy="22" r="13" fill={`hsl(${hue} 58% 79%)`} />
    <path d="M5 65C7 51 17 47 32 47S57 51 59 65Z" fill={`hsl(${clothes} 43% 41%)`} />
    <path d="M27 42H37V48C37 53 27 53 27 48Z" fill={skin} />
    <ellipse cx="32" cy="31" rx="13" ry="16" fill={skin} />
    <path d={hairStyles[(seed >>> 6) % hairStyles.length]} fill={hair} />
    <path d="M26 32h.1m11.9 0h.1M29 39q3 2 6 0" fill="none" stroke={hair} strokeWidth="1.7" strokeLinecap="round" />
    {Boolean(seed & 1) && <path d="M22 30h9v5h-9zm11 0h9v5h-9m-2-3h2" fill="none" stroke={hair} strokeWidth="1.1" />}
  </svg>;
}
