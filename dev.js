import http from 'node:http'
import {bundle} from './build.js'
import {database} from './local-db.js'
import {networkInterfaces} from 'node:os'
await bundle()
const app=(await import('./dist/server/index.js')).default
const DB=database()
const option=k=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:null
const port=Number(option('--port')||process.env.PORT)||3000
http.createServer(async(req,res)=>{
 try{
 const body=[]
 for await(const chunk of req)body.push(chunk)
 const response=await app.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body.length?Buffer.concat(body):undefined}),{DB})
 res.writeHead(response.status,Object.fromEntries(response.headers))
 res.end(Buffer.from(await response.arrayBuffer()))
 }catch(err){console.error(err);res.writeHead(500).end()}
}).listen(port,option('--host')||'0.0.0.0',()=>{
 for(const iface of Object.values(networkInterfaces()).flat())if(iface.family==='IPv4')console.log('http://'+iface.address+':'+port)
})
