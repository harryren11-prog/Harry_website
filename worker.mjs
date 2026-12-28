import {guestbook} from './book.mjs';
export {Guestbook} from './book.mjs';
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith('/api/notes')){
   try{return await guestbook(request,env)}
   catch{return Response.json({error:'The guestbook is unavailable. Please try again later.'},{status:503})}
  }
  async function page(status){
   const result=await env.ASSETS.fetch(new Request(new URL('/'+status,url)));
   if(!result.ok)throw Error('Missing error template');
   return new Response(request.method==='HEAD'?null:result.body,{status,headers:{'Content-Type':'text/html; charset=UTF-8','Cache-Control':'no-store'}});
  }
  try{
   if(url.pathname==='/400'||url.pathname==='/500')return await page(Number(url.pathname.slice(1)));
   const response=await env.ASSETS.fetch(request);
   if(response.status===400||response.status===500)return await page(response.status);
   return response;
  }catch{
   try{return await page(500)}catch{return new Response('Something went wrong. Please try again later.',{status:500})}
  }
 }
};
