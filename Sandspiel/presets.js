"use strict";
(() => {
  const material = {wall:1, sand:2, water:3, wood:7, ice:9};
  function dot(x,y,size,m) {
    window.u.paint(Math.round(x),Math.round(y),size,material[m]);
  }
  function beam(x,y,endX,endY,size,m) {
    const steps=Math.max(1,Math.ceil(Math.hypot(endX-x,endY-y)));
    for(let i=0;i<=steps;i++) dot(x+(endX-x)*i/steps,y+(endY-y)*i/steps,size,m);
  }
  function fill(left,top,right,bottom,m) {
    for(let x=left;x<=right;x++) for(let y=top;y<=bottom;y++) dot(x,y,1,m);
  }
  function ground(profile) {
    for(let x=0;x<300;x++) {
      const y=Math.round(profile(x));
      fill(x,y,x,y+3,"sand");
      fill(x,y+4,x,299,"wall");
    }
  }
  // A tapered limb follows a curved centreline. Tips carry the same Leaf
  // crowns that the interactive brush creates, including their wood anchors.
  function limb(x,y,cx,cy,ex,ey,base,tip) {
    const steps=Math.ceil(Math.hypot(cx-x,cy-y)+Math.hypot(ex-cx,ey-cy));
    for(let i=0;i<=steps;i++){
      const t=i/steps,k=1-t;
      dot(k*k*x+2*k*t*cx+t*t*ex,k*k*y+2*k*t*cy+t*t*ey,
        Math.max(1,Math.round(base*k+tip*t)),"wood");
    }
  }
  function leafTip(x,y,angle,size) {
    window.foliage.paint(Math.round(x),Math.round(y),size,angle);
  }
  function tree(x,y,h) {
    const lean=Math.sin(x)*h*.09;
    limb(x,y,x+lean,y-h*.52,x+lean*2,y-h,Math.max(4,h*.12),2);
    for(const side of [-1,1]){
      const ex=x+side*h*.32,ey=y-h*(side<0?.71:.81);
      limb(x+lean,y-h*.34,ex-side*4,ey+12,ex,ey,4,1);
      leafTip(ex,ey,side<0?-2.45:-.75,3);
    }
    leafTip(x+lean*2,y-h,-1.55,5);
  }
  function house(x,y,w,h) {
    const top=y-h,ridge=top-w*.3,peak=x+w*.62;
    // Raised stone footing, cut-out door and two glazed windows.
    fill(x-2,y-2,x+w+2,y,"wall");
    fill(x,top,x+w,y-3,"wood");
    const door=x+Math.round(w*.47),doorW=Math.max(4,Math.round(w*.14));
    for(let dx=door;dx<door+doorW;dx++)for(let dy=y-Math.round(h*.60);dy<y-2;dy++)window.u.paint(dx,dy,1,0);
    for(const fraction of [.21,.79]){
      const wx=Math.round(x+w*fraction),wy=Math.round(top+h*.42);
      const half=Math.max(2,Math.round(w*.09));
      for(let dx=-half;dx<=half;dx++)for(let dy=-3;dy<=3;dy++){
        if(dx===0||dy===0)continue;
        window.u.paint(wx+dx,wy+dy,1,0);dot(wx+dx,wy+dy,1,"ice");
      }
      beam(wx-half-1,wy+4,wx+half+1,wy+4,2,"wood");
    }
    for(let dx=x-4;dx<=x+w+4;dx++){
      const t=dx<peak?(dx-x+4)/(peak-x+4):(x+w+4-dx)/(x+w+4-peak);
      const roof=Math.round(top-(top-ridge)*t);
      if(dx>=x&&dx<=x+w)fill(dx,roof,dx,top,"wood");
      dot(dx,roof,3,"wall");
    }
    fill(x+Math.round(w*.24),Math.round(ridge)-3,x+Math.round(w*.24)+3,top-3,"wall");
  }
  function oldOak(){
    ground(x=>Math.round(281-5*Math.exp(-((x-151)**2)/3100)+2*Math.sin(x/37)));
    for(const run of oakWoodRuns.split(";")){
      const [y,left,right]=run.split(",").map(Number);
      fill(left,y,right,y,"wood");
    }
    for(const [x,y,direction] of oakLeafTips)leafTip(x,y,direction*Math.PI/8,7);
    for(let x=176;x<300;x++)for(let y=267;y<283;y++)dot(x,y,1,"water");
  }
  const scenes=[
    ["旷野古橡","水边的阔冠大树，粗主干托起分层舒展的长枝。",oldOak],
    ["峡谷水坝","用 Empty 擦开木闸，让水冲进下游。",()=>{
      ground(x=>242+18*Math.sin(x/64));
      fill(127,107,134,271,"wood");
      fill(0,124,126,269,"water");
      house(181,235,34,24); tree(255,250,32);
    }],
    ["林间村落","用 Fire 点燃树冠，观察火势如何蔓延。",()=>{
      ground(()=>253);
      for(const [x,h] of [[23,56],[57,43],[83,61],[240,50],[276,63]]) tree(x,253,h);
      house(103,252,59,34); house(175,252,42,26);
    }],
    ["冰湖木桥","用 Fire 融冰，或用 Empty 拆掉桥面。",()=>{
      ground(x=>x<54||x>245?213:269);
      fill(54,232,245,268,"water"); fill(54,226,245,231,"ice");
      beam(44,195,255,195,4,"wood");
      for(let x=55;x<245;x+=38){
        beam(x,195,x,268,3,"wood");
        beam(x,194,x+19,180,3,"wood"); beam(x+19,180,x+38,194,3,"wood");
      }
      tree(24,212,34); tree(276,212,42);
    }],
    ["悬空沙仓","用 Empty 擦开仓底，看沙子落入漏斗。",()=>{
      ground(()=>279);
      for(const x of [33,111,189]){
        fill(x,62,x+3,138,"wood"); fill(x+60,62,x+63,138,"wood");
        fill(x,135,x+63,138,"wood"); fill(x+4,84,x+59,134,"sand");
      }
      beam(10,160,135,236,5,"wall"); beam(289,160,165,236,5,"wall");
    }]
  ];
  const panel=document.getElementById("presets");
  for(const [name,hint,build] of scenes){
    const button=document.createElement("button");
    button.type="button"; button.textContent=name; button.title=hint;
    button.onclick=()=>{
      if(!window.u||!window.UI||!window.resetPresetWorld)return;
      window.stopboot=true;
      window.u.push_undo();
      window.resetPresetWorld();
      build();
      window.foliage.maturePreset();
      window.UI.play();
      panel.open=false;
    };
    panel.append(button);
  }
})();
