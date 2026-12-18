import { Suspense } from "react";
import Messaging from "@/components/dev3/Messaging";
export default function Page(){return <Suspense fallback={<p>Loading messages…</p>}><Messaging/></Suspense>}
