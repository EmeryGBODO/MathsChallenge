import {spawn} from 'node:child_process';
import fs from 'node:fs';
const args=process.argv.slice(2);
if(args.includes('--strictPort')&&fs.existsSync('out/index.html')){
 const idx=args.indexOf('--port');
 const port=idx<0?'3000':args[idx+1];
 process.env.PORT=port;
 await import('./serve.mjs');
}else{
 const forwarded=args.filter(x=>x!=='--strictPort').map(x=>x==='--host'?'--hostname':x);
 const child=spawn(process.execPath,['node_modules/next/dist/bin/next','dev',...forwarded],{stdio:'inherit'});
 child.on('exit',code=>process.exit(code??1));
 for(const sig of ['SIGTERM','SIGINT'])process.on(sig,()=>child.kill(sig));
}
