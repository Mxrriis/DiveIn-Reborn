const fs=require('node:fs'),http=require('node:http'),{WebSocketServer}=require('ws')
const output='online/pages/dist'
if(!fs.existsSync(output+'/index.html'))throw Error('Run npm run build first.')
const origin='http://127.0.0.1:8894'
const server=http.createServer((req,res)=>{
 const path=req.url==='/'?'/index.html':req.url
 if((path!=='/index.html'&&!/^\/assets\/[a-zA-Z0-9_-]+\.(bin|webp|png)$/.test(path))||!fs.existsSync(output+path)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',path==='/index.html'?'text/html;charset=utf-8':path.endsWith('.bin')?'application/octet-stream':'image/'+path.split('.').pop())
 fs.createReadStream(output+path).pipe(res)
})
const sockets=new WebSocketServer({server,path:'/connect',maxPayload:1800,verifyClient:info=>info.origin===origin})
// Use the checked-in Worker with a local, in-memory Durable Object adapter.
const code=fs.readFileSync('online/src/worker.js','utf8').replace(/^import .*$/m,'').replace('export default','const entry=').replace('export class','class')
const Reef=Function('DurableObject',code+';return Reef')(class{})
let alarm=null,timer
const storage={get:async()=>[],put:async()=>{},getAlarm:async()=>alarm,setAlarm:async t=>{
 clearTimeout(timer);alarm=t;timer=setTimeout(()=>{alarm=null;reef.alarm()},Math.max(0,t-Date.now()))
}}
const reef=new Reef({storage,getWebSockets:()=>[...sockets.clients],blockConcurrencyWhile:f=>f()},{})
sockets.on('connection',w=>{
 w.serializeAttachment=()=>{}
 w.on('message',data=>reef.webSocketMessage(w,data.toString()).catch(()=>w.close(1011)))
 w.on('close',()=>reef.webSocketClose(w))
 w.on('error',()=>reef.webSocketError(w))
})
server.listen(8894,'127.0.0.1',()=>console.log('Open '+origin))
