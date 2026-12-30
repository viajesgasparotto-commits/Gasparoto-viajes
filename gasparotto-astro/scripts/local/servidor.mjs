import { DatabaseSync } from "node:sqlite"; import http from "node:http"; import fs from "node:fs";
const R=process.argv[2]||new URL("../../",import.meta.url).pathname;
const { onRequest: pages } = await import(R+"functions/_middleware.js"); const { onRequest: api } = await import(R+"functions/api/[[path]].js");
const { addDays, todayBA } = await import(R+"functions/lib/booking.js");
const db=new DatabaseSync(":memory:");
const mk=(sql,args=[])=>({bind:(...a)=>mk(sql,a),run:async()=>{const r=db.prepare(sql).run(...args);return{meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}},first:async()=>db.prepare(sql).get(...args)??null,all:async()=>({results:db.prepare(sql).all(...args)})});
const O=process.env.ORIGEN||"http://localhost:8788"; let country="AR", paid=false;
const env={DB:{prepare:s=>mk(s),batch:async l=>{for(const x of l)await x.run();return[]}},SITE_URL:O,ADMIN_PASSWORD:"clave-general-123",SITE_LANG:"pt-BR",WHATSAPP_NUMBER:"5491155551234",MP_ACCESS_TOKEN:"TEST-1",MPAR_ACCESS_TOKEN:"APP_USR-1",ASSETS:{fetch:async u=>{const p=new URL(u.url||u).pathname,f=R+"dist"+p+(p.endsWith("/")?"index.html":"");return fs.existsSync(f)&&fs.statSync(f).isFile()?new Response(fs.readFileSync(f),{headers:{"content-type":"text/html"}}):new Response("",{status:404})}}};
globalThis.fetch=async(u,o)=>{u=String(u);
 if(u.includes("er-api"))return Response.json({result:"success",rates:{ARS:295,USD:0.18}});
 if(u.endsWith("/v1/payments"))return Response.json({id:9876,point_of_interaction:{transaction_data:{qr_code:"000201PIXDEMO",qr_code_base64:""}}});
 if(u.includes("/v1/payments/"))return Response.json({id:9876,status:paid?"approved":"pending",transaction_amount:300,external_reference:"x"});
 if(u.includes("/checkout/preferences"))return Response.json({id:"pref1",init_point:"https://www.mercadopago.com.ar/checkout/x"},{status:201});
 return new Response("{}",{status:404})};
let ip=0,cookie="";
const call=async(m,p,b)=>{const h={"content-type":"application/json","cf-connecting-ip":"10.9."+(ip++%250)+".1"};if(cookie)h.cookie=cookie;const r=await api({request:new Request(O+"/api/"+p,{method:m,headers:h,body:b&&JSON.stringify(b)}),env,params:{path:p.split("?")[0].split("/")}});const t=await r.text();const c=(r.headers.get("set-cookie")||"").match(/gv_admin=[\w.]+/);if(c)cookie=c[0];if(r.status>=400)console.log(m,p,r.status,t.slice(0,200));return JSON.parse(t||"null")};
await call("POST","login",{password:"clave-general-123"}); await call("GET","categories");
for(const [s,l] of [["city-tour","City tour"],["show-de-tango","Show de tango"],["uruguay","Uruguay"]]) await call("POST","categories",{kind:"packages",slug:s,label:l});
const img="/assets/city-tour.webp";
const add=async(o,cfg)=>{const r=await call("POST","packages",{published:1,content:"<p>Um passeio completo pela cidade.</p>",price_old:"",image:img,...o,meta:JSON.stringify(o.meta||{kind:"servicio"})});if(cfg!==null)await call("PUT","booking-config/"+r.id,{booking_enabled:1,min_pax:1,max_pax:8,daily_capacity:15,weekdays:[0,1,2,3,4,5,6],min_advance_days:1,horizon_days:90,pay_mode:"pix",...cfg});return r};
const pol=[["menores","0 a 2 anos: grátis\n3 a 5 anos: pagam 50%\nA partir de 6 anos: tarifa de adulto","",""]];
await add({title:"City Tour Clássico",category:"city-tour",price:"R$ 150",price_old:"R$ 200",excerpt:"Descubra Buenos Aires em um City Tour de 4h30, com mais de 40 pontos turísticos, 7 paradas, visitas guiadas e degustação de vinhos argentinos.",meta:{kind:"servicio",kids:1,facts:[["Duração","4 horas e 30 minutos"]],gallery:["/assets/tango.webp","/assets/delta.webp","/assets/hero-obelisco.webp","/assets/equipo.webp"],policies:pol}});
await add({title:"Passeio a Tigre e Delta",category:"paseos",price:"R$ 200",excerpt:"Navegação pelo Delta."});
await add({title:"Palacio Tango",category:"show-de-tango",price:"R$ 180",excerpt:"Show de tango.",meta:{kind:"servicio",times:[["20:00",""],["22:00",""]],options:[["Só show","R$ 180"],["Jantar e show","R$ 450"]]}},{time_booking:1,daily_capacity:6});
await add({title:"Colonia del Sacramento",category:"uruguay",price:"R$ 485",excerpt:"Uruguai."});
await add({title:"Pacote Clássico",category:"paseos",price:"R$ 1",excerpt:"City Tour e tango.",meta:{kind:"paquete",parts:["city-tour-classico","palacio-tango"],plan:[["city-tour-classico",1,"",""],["palacio-tango",2,"","Só show"]],pmode:"fijo",auto:1,disc:5}});
await add({title:"Señor Tango 2x1",category:"show-de-tango",price:"R$ 200",excerpt:"2x1",meta:{kind:"servicio",qty:[[2,"R$ 200"],[4,"R$ 400"]]}});
await add({title:"Transfer AEP",accepts_children:1,category:"paseos",price:"R$ 145",excerpt:"Valor total, até 4 pessoas",meta:{kind:"servicio",qty:[[1,"R$ 145"],[2,"R$ 145"],[3,"R$ 145"],[4,"R$ 145"]]}});
await add({title:"Transfer sob consulta",category:"paseos",price:"R$ 145",excerpt:"x"},null);
await call("PUT","pay-config",{fx:{on:true,margin:0}}); console.log("fx",JSON.stringify(await call("GET","fx")), db.prepare("SELECT slug,price FROM packages").all().map(x=>x.slug+" "+x.price).join(", "));
const T={css:"text/css",js:"text/javascript",webp:"image/webp",png:"image/png",svg:"image/svg+xml"};
http.createServer(async(q,s)=>{const u=new URL(q.url,O);try{
 if(u.pathname=="/__c"){country=u.searchParams.get("c")||country;return s.end("ok")}
 if(u.pathname=="/__pay"){db.exec("UPDATE bookings SET status='pagada', paid_at=CURRENT_TIMESTAMP WHERE status='pendiente'");return s.end("ok")}
 if(u.pathname=="/__precio"){const x=db.prepare("SELECT id FROM packages WHERE slug=?").get(u.searchParams.get("s"));return s.end(JSON.stringify(await call("PUT","packages/"+x.id,{price:u.searchParams.get("p")})??"ok"))}
 if(u.pathname=="/__aviso")return s.end(JSON.stringify(await call("POST","avisos-app",{titulo:u.searchParams.get("t"),texto:"Mensagem de teste",camino:u.searchParams.get("c")||"",igual:true})))
 if(u.pathname==="/admin/"){s.setHeader("content-type","text/html");return s.end(fs.readFileSync(R+"dist/admin/index.html"))}
 const f=R+"public"+u.pathname;if(/\.\w+$/.test(u.pathname)&&fs.existsSync(f)){s.setHeader("content-type",T[f.split(".").pop()]||"application/octet-stream");return s.end(fs.readFileSync(f))}
 const ch=[];for await(const c of q)ch.push(c);const h={...q.headers,"cf-ipcountry":country,"cf-connecting-ip":"10.8."+(ip++%250)+"."+(ip%200)};delete h.connection;delete h["content-length"];
 const rq=new Request(O+q.url,{method:q.method,headers:h,body:ch.length?Buffer.concat(ch):undefined});
 const r=u.pathname.startsWith("/api/")?await api({request:rq,env,params:{path:u.pathname.slice(5).split("/")},waitUntil(){}}):await pages({request:rq,env,next:async()=>new Response("no",{status:404}),waitUntil(){}});
 s.statusCode=r.status;r.headers.forEach((v,k)=>s.setHeader(k,v));s.end(Buffer.from(await r.arrayBuffer()))}catch(e){console.log("ERR",u.pathname,e.stack);s.statusCode=500;s.end("x")}}).listen(8788,()=>console.log("UP"));
