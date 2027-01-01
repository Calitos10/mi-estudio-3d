import fs from 'node:fs'; import { muestras } from './motor/render.mjs';
const [,, N, llenos, espejo, id='x', sombra='1']=process.argv, M=['amparo','nora','leo','tomas'];
const actores=Array.from({length:+N},(_,i)=>({modelo:i<+llenos?'amparo-full':M[i%4],personaje:'p'+i,pos:[-1.3+(i%4)*.85,1.0-Math.floor(i/4)*.95],giro:0,sentado:{asiento:.47,brazos:.735,ancho:.215,alcance:.27},emociones:[{t:0,emocion:'dormido'}],cabeza:[{t:0,giro:[0,0,0]},{t:1,giro:[35,0,0]}]}));
const luces=[0,1,2].map(i=>({punto:true,desde:[-.6+i*.6,1.7,2.3-i],color:'#ffb870',fuerza:3,...(i<+sombra?{sombra:true}:{})}));
const plano={id,escenario:'comedor',duracion:4,camara:{fov:55,pulso:.002,desenfoque:.006,claves:[{t:0,pos:[0,1.5,2.45],mira:[0,.9,-1],foco:[0,1,0]},{t:4,pos:[0,1.45,2.3],mira:[0,.9,-1],foco:[0,1,0]}]},actores,luces,...(espejo==='0'?{espejos:[]}:{})};
const a=Date.now(),f=await muestras({plano,tam:[1080,1920],semilla:7,tiempos:[1,1.3,1.6,1.9],carpeta:'sale'}),m=f.map(x=>fs.statSync(x).mtimeMs);
console.log(`${N} personas (${llenos} completas) espejo ${espejo}: preparar ${((m[0]-a)/1000).toFixed(1)} s; por fotograma ${((m[3]-m[0])/3000).toFixed(2)} s`);
