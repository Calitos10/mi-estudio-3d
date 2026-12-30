import{chromium}from'playwright-core';import fs from'fs';
const b=await chromium.launch({executablePath:process.env.CH||'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));await p.setContent('<body style="margin:0"></body>');
await p.evaluate(g=>{window.GLB=g},fs.readFileSync('hib.glb').toString('base64'));await p.evaluate(g=>{window.HDR=g},fs.readFileSync('luz.hdr').toString('base64'));await p.addScriptTag({path:'oh.js'});
console.log(await p.evaluate(()=>window.go()));const t=Date.now();await p.screenshot({path:'../hibrido.png'});console.log('captura ms',Date.now()-t);await b.close();
