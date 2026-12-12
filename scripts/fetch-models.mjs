import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const entries=[["survivor","assets/characters/q-toonshooter-u-casual-male.glb","c2720130bf05b87093c181d9c75156115259c722","Quaternius"],["infected","assets/buildings/k-graveyard-character-zombie.glb","2322c4976eac6e7bb3cf72ebaa0cce9eb56d4322","Kenney"],["pine","assets/buildings/k-graveyard-pine.glb","760887ad2e1d0a1e4af58ce24f7bca8946019a2a","Kenney"],["rock","assets/nature/k-nature-rock-largea.glb","40e1365a43b706bd78c2658b48b189c9a35f8923","Kenney"],["tent","assets/nature/k-mini-forest-tent.glb","d372b699d620c780be8970398dfe49e60ddb2b2f","Kenney"]];
const base='https://raw.githubusercontent.com/Touhid-HZ/shooter-asset-library/1009454e3be1490de7e25a14191a3f3248b06a6d/';
function sha(b){return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')}
await mkdir('public/models',{recursive:true});
for(const [key,path,expected] of entries){
  const out='public/models/'+key+'.glb';
  let b;try{b=await readFile(out)}catch{}
  if(!b||sha(b)!==expected){
    const res=await fetch(base+path,{signal:AbortSignal.timeout(30000)});
    if(!res.ok)throw Error('Asset '+key+' download '+res.status);
    b=Buffer.from(await res.arrayBuffer());
    if(sha(b)!==expected)throw Error('Asset '+key+' Git blob checksum mismatch');
    if(b.toString('ascii',0,4)!=='glTF')throw Error('Invalid GLB '+key);
    await writeFile(out,b);
  }
  const n=b.readUInt32LE(12);const j=JSON.parse(b.subarray(20,20+n).toString());
  console.log(key,b.length+' bytes', 'skins='+ (j.skins?.length||0),'animations='+JSON.stringify((j.animations||[]).map(a=>a.name)));
}
