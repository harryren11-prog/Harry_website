const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(error,status=400)=>json({error},status);
const encode=s=>new TextEncoder().encode(s);
export async function guestbook(req,env){
 const url=new URL(req.url),admin=url.pathname==='/api/notes/review';
 if(!admin&&url.pathname!=='/api/notes')return fail('Unknown page.',404);
 if(!['GET','POST'].includes(req.method))return fail('Method unavailable.',405);
 if(req.headers.get('Origin')&&req.headers.get('Origin')!==url.origin)return fail('Open the guestbook directly.',403);
 const key=env.GUESTBOOK_KEY;
 if(!key||key.length<24||!env.NOTES)return fail('My guestbook is still being set up. Please come back soon.',503);
 if(admin){
  const a=encode(req.headers.get('Authorization')||''),b=encode('Bearer '+key);
  if(a.length!==b.length||!crypto.subtle.timingSafeEqual(a,b))return fail('Check your review key.',401);
 }
 let payload={};
 if(req.method==='POST'){
  if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return fail('Please use the guestbook form.',415);
  const reader=req.body?.getReader();if(!reader)return fail('Empty note.');
  let size=0,body='';const decoder=new TextDecoder();
  while(true){
   const {done,value}=await reader.read();if(done)break;
   size+=value.length;if(size>4096){reader.cancel();return fail('Note too long.',413)}
   body+=decoder.decode(value,{stream:true});
  }
  try{payload=JSON.parse(body+decoder.decode())}catch{return fail('Invalid note.')}
  if(!payload||typeof payload!=='object')return fail('Invalid note.');
 }
 const stub=env.NOTES.get(env.NOTES.idFromName('harrys-corner-v1'));
 return stub.fetch(new Request(url,{method:'POST',body:JSON.stringify({
  admin,write:req.method==='POST',payload,ip:req.headers.get('CF-Connecting-IP')||'local'
 })}));
}
export class Guestbook {
 constructor(ctx){
  this.sql=ctx.storage.sql;
  this.sql.exec("CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, message TEXT, created INTEGER, approved INTEGER DEFAULT 0)");
  this.sql.exec("CREATE INDEX IF NOT EXISTS by_status ON notes(approved,id)");
  this.recent=new Map();
 }
 async fetch(req){
  const {admin,write,payload,ip}=await req.json();
  const sql=(q,...params)=>this.sql.exec(q,...params).toArray();
  if(!write){
   const params=new URL(req.url).searchParams;
   const approved=admin&&params.get('list')!=='public'?0:1;
   const before=Number(params.get('before'))||Number.MAX_SAFE_INTEGER;
   if(!Number.isSafeInteger(before)||before<1)return fail('Invalid page.');
   const rows=sql('SELECT id,name,message,created FROM notes WHERE approved=? AND id<? ORDER BY id DESC LIMIT 13',approved,before);
   return json({notes:rows.slice(0,12),more:rows.length>12});
  }
  if(admin){
   const {id,action}=payload;
   if(!Number.isSafeInteger(id)||!['approve','delete'].includes(action))return fail('Unknown action.');
   const changed=sql(action==='approve'?'UPDATE notes SET approved=1 WHERE id=? AND approved=0 RETURNING id':'DELETE FROM notes WHERE id=? RETURNING id',id);
   return changed.length?json({ok:true}):fail('This note has already changed. Reload the list.',409);
  }
  const clean=s=>typeof s==='string'?s.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim():'';
  const name=clean(payload.name).replace(/\s+/g,' ')||'Anonymous',message=clean(payload.message);
  if(payload.website||name.length>32||!message||message.length>400)return fail('Use up to 32 characters for your name and 400 for your note.');
  const now=Date.now();
  for(const [k,time] of this.recent)if(now-time>=60000)this.recent.delete(k);
  if(this.recent.has(ip))return fail('Please wait a minute before sending another note.',429);
  if(sql('SELECT COUNT(*) AS n FROM notes WHERE approved=0')[0].n>=250)return fail('My inbox is full. Try again later.',503);
  if(sql('SELECT id FROM notes WHERE message=? AND name=? AND created>? LIMIT 1',message,name,now-86400000).length)return fail('I already have that note. Thank you!',409);
  sql('INSERT INTO notes(name,message,created) VALUES(?,?,?)',name,message,now);
  this.recent.set(ip,now);
  return json({ok:true},201);
 }
}
