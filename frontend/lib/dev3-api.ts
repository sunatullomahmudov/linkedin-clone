"use client";
import { apiRequest, tokenKey } from "./api";
export function request<T>(path:string, method="GET", body?:unknown) {
  const token=localStorage.getItem(tokenKey);
  const headers:Record<string,string>={Authorization:"Bearer "+(token??"")};
  if(body!==undefined && !(body instanceof FormData)) headers["Content-Type"]="application/json";
  return apiRequest<T>(path,{method,headers,body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)});
}
export type Company={id:string;ownerId:string;name:string;logoUrl:string;industry:string;size:string;location:string;about:string;website:string;followersCount:number;isFollowing:boolean;jobs:Job[]};
export type Job={id:string;companyId:string;recruiterId:string;company:string;logoUrl:string;title:string;location:string;type:string;level:string;description:string;requirements:string[];isOpen:boolean;isSaved:boolean;hasApplied:boolean;createdAt:string};
export type Application={id:string;jobId:string;userId:string;status:string;coverLetter:string;cvUrl:string;job?:Job;applicant?:{firstName:string;lastName:string}};
export type Person={id:string;firstName:string;lastName:string;headline:string;avatarUrl:string};
export type Message={id:string;senderId:string;receiverId:string;text:string;imageFile?:string;read:boolean;createdAt:string;editedAt?:string};
export type Conversation={user:Person;lastMessage:Message|null;unread:number;online:boolean};
