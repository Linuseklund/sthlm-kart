import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
export async function bundle(){
 const out='dist/server'
 await mkdir(out,{recursive:true})
 const assets={}
 for(const file of await readdir('assets')){
  const type={mp3:'audio/mpeg',png:'image/png',webp:'image/webp',woff2:'font/woff2'}[file.split('.').at(-1)]
  if(type)assets['/'+file]=[type,(await readFile('assets/'+file)).toString('base64')]
 }
 const js=await build({entryPoints:['src/main.js'],bundle:true,format:'esm',minify:true,write:false})
 assets['/app.js']=['application/javascript;charset=utf-8',js.outputFiles[0].text]
 assets['/style.css']=['text/css;charset=utf-8',await readFile('src/style.css','utf8')]
 assets['/']=['text/html;charset=utf-8',await readFile('src/index.html','utf8')]
 assets['/manifest.webmanifest']=['application/manifest+json',await readFile('src/manifest.webmanifest','utf8')]
 const version=createHash('sha256').update(JSON.stringify(assets)).digest('hex').slice(0,16)
 assets['/sw.js']=['application/javascript;charset=utf-8',(await readFile('src/sw.js','utf8'))
  .replace('__VERSION__',version).replace('__OFFLINE_FILES__',JSON.stringify(Object.keys(assets)))]
 await mkdir('dist/web',{recursive:true})
 for(const [path,[mime,data]] of Object.entries(assets)){
  const binary=mime.startsWith('audio')||mime.startsWith('font')||mime.startsWith('image')
  await writeFile('dist/web'+(path==='/'?'/index.html':path),binary?Buffer.from(data,'base64'):data)
 }
 const worker=`import {serveGame} from './src/api.js';const files=${JSON.stringify(assets)}
 export default {async fetch(req,env){
  const path=new URL(req.url).pathname
  if(path==='/api')return serveGame(req,env.DB)
  if(!Object.hasOwn(files,path))return new Response('Sidan saknas',{status:404})
  const [type,data]=files[path],binary=type.startsWith('audio')||type.startsWith('font')||type.startsWith('image')
  return new Response(binary?Uint8Array.from(atob(data),c=>c.charCodeAt(0)):data,{headers:{'Content-Type':type,'Cache-Control':binary?'public,max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'}})
 }}`
 await build({stdin:{contents:worker,resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,outfile:out+'/index.js'})
 await cp('.openai','dist/.openai',{recursive:true})
 await cp('drizzle','dist/drizzle',{recursive:true})
 return assets
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)await bundle()
