import Career from "@/components/dev3/Career";
export default async function Page({params}:{params:Promise<{id:string}>}) {const {id}=await params;return <Career mode="companyForm" id={id}/>;}
