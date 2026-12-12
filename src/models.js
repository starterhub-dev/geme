import {SceneLoader,TransformNode,Vector3,DynamicTexture,StandardMaterial,Color3,MeshBuilder,Texture} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

// Load a model once, then instantiate independent rigs for game entities.
export async function loadModel(scene,key){
  return SceneLoader.LoadAssetContainerAsync(import.meta.env.BASE_URL+'models/',key+'.glb',scene);
}
export function attachModel(scene,container,owner,height,name){
  let entries,pivot;
  try{
    entries=container.instantiateModelsToScene(n=>name+'_'+n,false,{doNotInstantiate:true});
    pivot=new TransformNode(name+'_visual',scene);
    for(const n of entries.rootNodes)n.parent=pivot;
    let min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity),count=0;
    for(const m of pivot.getChildMeshes()){
      if(!m.getTotalVertices())continue;
      m.computeWorldMatrix(true);
      const b=m.getBoundingInfo().boundingBox;
      min=Vector3.Minimize(min,b.minimumWorld);max=Vector3.Maximize(max,b.maximumWorld);count++;
    }
    const h=max.y-min.y;
    if(!count||!Number.isFinite(h)||h<.0001)throw Error('invalid model bounds '+name);
    const scale=height/h;
    pivot.scaling.setAll(scale);
    pivot.position.set(-(min.x+max.x)*.5*scale,-min.y*scale,-(min.z+max.z)*.5*scale);
    pivot.parent=owner;
    for(const g of entries.animationGroups)g.stop();
    const groups=entries.animationGroups;
    const pick=patterns=>patterns.map(p=>groups.find(g=>p.test(g.name))).find(Boolean);
    const clips={idle:pick([/idle/i,/stand/i]),walk:pick([/walk/i,/run/i,/move/i]),attack:pick([/melee/i,/punch/i,/attack/i,/hit/i])};
    let current=null;
    return {pivot,baseY:pivot.position.y,groups,clips,setMotion(m){
      const next=clips[m]||(m==='attack'?clips.idle:null);
      if(next===current)return;
      current?.stop();current=next||null;
      if(current){current.reset();current.start(m!=='attack');}
    },dispose(){for(const g of groups)g.dispose();for(const s of entries.skeletons)s.dispose();pivot.dispose();}};
  }catch(e){
    if(entries){for(const g of entries.animationGroups)g.dispose();for(const s of entries.skeletons)s.dispose();}
    if(pivot)pivot.dispose();else if(entries)for(const n of entries.rootNodes)n.dispose();
    throw e;
  }
}
export function terrainArt(scene,ground,material){
  const tex=new DynamicTexture('terrain-noise',{width:512,height:512},scene,true);
  const c=tex.getContext();let seed=4821;const r=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  c.fillStyle='#69735a';c.fillRect(0,0,512,512);
  for(let i=0;i<4200;i++){
    const x=r()*512,y=r()*512,a=.08+r()*.24;
    c.fillStyle=r()>.5?'rgba(35,44,29,'+a+')':'rgba(151,137,94,'+a+')';
    c.fillRect(x,y,1+r()*7,1+r()*4);
  }
  for(let i=0;i<230;i++){
    const x=r()*512,y=r()*512;c.strokeStyle=r()>.5?'#778264':'#4e5e43';c.lineWidth=1;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*5,y-2-r()*5);c.stroke();
  }
  tex.update();tex.wrapU=tex.wrapV=Texture.WRAP_ADDRESSMODE;tex.uScale=tex.vScale=14;tex.anisotropicFilteringLevel=4;
  material.diffuseColor=Color3.White();material.diffuseTexture=tex;
  const shadowTex=new DynamicTexture('contact-shadow',{width:64,height:64},scene,true);
  const sc=shadowTex.getContext();const g=sc.createRadialGradient(32,32,2,32,32,31);
  g.addColorStop(0,'rgba(14,20,13,.65)');g.addColorStop(.45,'rgba(14,20,13,.35)');g.addColorStop(1,'rgba(14,20,13,0)');
  sc.clearRect(0,0,64,64);sc.fillStyle=g;sc.fillRect(0,0,64,64);shadowTex.hasAlpha=true;shadowTex.update();
  const sm=new StandardMaterial('contact-shadow-mat',scene);sm.diffuseTexture=shadowTex;sm.useAlphaFromDiffuseTexture=true;sm.disableLighting=true;sm.emissiveColor=Color3.White();sm.specularColor=Color3.Black();sm.backFaceCulling=false;
  return (parent,w,d=w)=>{const s=MeshBuilder.CreateGround('contact shadow',{width:w,height:d},scene);s.parent=parent;s.position.y=.025;s.material=sm;s.isPickable=false;return s;};
}
