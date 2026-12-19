import { T } from "@/lib/i18n";
import { Suspense } from "react";
import Messaging from "@/components/dev3/Messaging";
export default function Page(){return <Suspense fallback={<p><T text={"Loading messages…"} /></p>}><Messaging/></Suspense>}
