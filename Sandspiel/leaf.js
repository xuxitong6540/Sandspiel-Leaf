"use strict";
// A leaf spans several cells. Keep its stem, blade and motion together while
// reading collisions, heat and velocity from the original simulation.
window.foliage = (() => {
  const layer = document.querySelector("#leaf-layer");
  let gesture = null;
  const ctx = layer.getContext("2d");
  const palette = ["#649344","#739846","#57884d","#87a74f"];

  let leaves = [], world, memory, cells, winds, width, height, frame = 0;
  const undo = [];
  let hadLeaves = false;
  const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
  function views() {
    cells = new Uint8Array(memory.buffer,world.cells(),width*height*4);
    winds = new Uint8Array(memory.buffer,world.winds(),width*height*4);
  }
  function type(x,y) {
    x=Math.round(x); y=Math.round(y);
    return x<0 || y<0 || x>=width || y>=height ? 1 : cells[(x*height+y)*4];
  }
  function anchor(x,y,radius) {
    let nearest=null, distance=radius*radius+1;
    for(let dx= -radius;dx<=radius;dx++) for(let dy= -radius;dy<=radius;dy++) {
      const d=dx*dx+dy*dy;
      if(d<distance && type(x+dx,y+dy)===7){nearest=[x+dx,y+dy];distance=d;}
    }
    return nearest;
  }
  function growthAngle(x,y,sx,sy) {
    if(x!==sx || y!==sy)return Math.atan2(y-sy,x-sx);
    // At a tip, extend away from the surrounding wood. On a symmetric
    // branch, choose an open side; keep the tie-break stable on repaint.
    let awayX=0,awayY=0;
    for(let dx=-9;dx<=9;dx++)for(let dy=-9;dy<=9;dy++){
      if(dx*dx+dy*dy<=81 && type(sx+dx,sy+dy)===7){awayX-=dx;awayY-=dy;}
    }
    const length=Math.hypot(awayX,awayY)||1;
    const seed=(sx*17+sy*31)%16;
    let bestAngle=0,bestScore=-Infinity;
    for(let i=0;i<16;i++){
      const angle=(i+seed)*Math.PI/8, vx=Math.cos(angle),vy=Math.sin(angle);
      let score=3*(vx*awayX+vy*awayY)/length;
      for(let r=2;r<=16;r+=2)if(type(sx+r*vx,sy+r*vy)===0)score++;
      if(score>bestScore){bestScore=score;bestAngle=angle;}
    }
    return bestAngle;
  }
  // Reserve the complete crown at planting time. A lost leaf never opens a bud slot.
  function paint(x,y,diameter,aim) {
    views();
    const stem=anchor(Math.round(x),Math.round(y),Math.max(12,Math.ceil(diameter/2)));
    if(!stem)return;
    let [sx,sy]=stem;
    const heading=aim ?? growthAngle(Math.round(x),Math.round(y),sx,sy);
    const vx=Math.cos(heading),vy=Math.sin(heading);
    // Move the bud to the bark on the chosen side of a thick limb.
    for(let r=1;r<=Math.max(width,height);r++){
      const px=Math.round(stem[0]+vx*r),py=Math.round(stem[1]+vy*r);
      if(type(px,py)!==7)break;
      sx=px;sy=py;
    }
    stem[0]=sx;stem[1]=sy;
    if(leaves.some(l=>l.stem && Math.hypot(l.stem[0]-sx,l.stem[1]-sy)<8 &&
      Math.cos(heading-l.heading)>.35))return;
    const spread=.85+Math.min(diameter,19)/65;
    const lean=(Math.random()-.5)*4;
    function place(side,forward){
      return [Math.round(sx+spread*(-vy*side+vx*forward)),
              Math.round(sy+spread*(vx*side+vy*forward))];
    }
    const lobes=[[-10,-8],[-7,-14],[0,-17],[7,-14],[11,-8]];
    const occupied=new Set();
    for(let branch=0;branch<lobes.length;branch++){
      const [bx,by]=lobes[branch];
      const fork=place(bx*.55,-by*.44);
      for(const [dx,dy] of [[0,3],[-3,2],[3,1],[0,-1],[-4,-1],[4,-2],[-2,-4],[2,-5],[0,-7]]){
        const [px,py]=place(bx+dx+lean,-by-dy);
        const key=px+":"+py;
        if(type(px,py)!==0||occupied.has(key))continue;
        occupied.add(key);
        leaves.push({x:px,y:py,stem,fork,heading,delay:Math.round(Math.hypot(px-sx,py-sy)*4+Math.random()*12),
          size:0,phase:Math.random()*6.28,color:(branch+Math.floor(Math.random()*3))%4,
          flip:px>fork[0]?1:-1,vx:0,vy:0,angle:0,burn:0});
      }
    }
    const bud=leaves.find(l=>l.stem===stem);
    if(bud){
      bud.delay=0;bud.size=.4;
    }
  }
  function move(l,wx,wy) {
    l.vx=clamp(.87*l.vx+wx*.35+.045*Math.sin(frame*.11+l.phase),-2,2);
    l.vy=clamp(.9*l.vy+.07+wy*.29,-1.7,1.4);
    const nx=clamp(l.x+l.vx,0,width-1),ny=clamp(l.y+l.vy,0,height-1);
    if(type(nx,l.y)===0)l.x=nx;else l.vx=0;
    if(type(l.x,ny)===0)l.y=ny;else l.vy=0;
    l.angle+=.045*Math.sin(frame*.09+l.phase)+l.vx*.08;
  }
  function step(){
    if(!leaves.length)return;
    views(); frame++;
    const initial=leaves.length;
    for(let i=0;i<initial;i++){
      const l=leaves[i],idx=(Math.round(l.x)*height+Math.round(l.y))*4;
      const wx=winds[idx]||winds[idx+1]?(winds[idx+1]-127.5)/32:0;
      const wy=winds[idx]||winds[idx+1]?(winds[idx]-127.5)/32:0;
      if(l.delay>0){
        if(type(...l.stem)!==7)l.dead=true;
        l.delay--;continue;
      }
      if(!l.burn){
        for(let dx=-2;dx<=2&&!l.burn;dx++)for(let dy=-2;dy<=2;dy++){
          if([6,8].includes(type(l.x+dx,l.y+dy))){l.burn=18;break;}
        }
      }
      if(l.burn){
        if(l.burn===18)world.paint(Math.round(l.x),Math.round(l.y),3,6);
        if(--l.burn===0)l.dead=true;
        continue;
      }
      if(l.stem&&(type(...l.stem)!==7||(window.UI?.state.selectedElement===-1 && Math.hypot(wx,wy)>2.1))){l.stem=null;}
      if(!l.stem){move(l,wx,wy);continue;}
      l.size=Math.min(1,l.size+.05);
    }
    leaves=leaves.filter(l=>!l.dead);
  }
  function draw(){
    if (!leaves.length && !hadLeaves) return;
    hadLeaves = leaves.length > 0;
    ctx.clearRect(0,0,layer.width,layer.height);
    // Integer-only rasterization shares the 300 × 300 sand grid.
    function twig(ax,ay,bx,by){
      const n=Math.max(1,Math.abs(bx-ax),Math.abs(by-ay));
      for(let k=0;k<=n;k++){
        const x=Math.round(ax+(bx-ax)*k/n),y=Math.round(ay+(by-ay)*k/n);
        if(type(x,y)===0)ctx.fillRect(x,y,1,1);
      }
    }
    ctx.fillStyle="#66523d";
    views();
    for(const l of leaves){
      if(!l.stem||l.delay>0)continue;
      twig(...l.stem,...l.fork);
      twig(...l.fork,Math.round(l.x),Math.round(l.y));
    }
    for(const l of leaves){
      if(l.delay>0)continue;
      const x=Math.round(l.x),y=Math.round(l.y);
      const flip=l.stem?l.flip:(Math.sin(l.angle)<0?-1:1);
      ctx.fillStyle=l.burn?"#84503b":"#476442";
      ctx.fillRect(x-1,y,3,1);
      if(l.size<.4)continue;
      ctx.fillStyle=l.burn?"#dc893e":palette[l.color];
      ctx.fillRect(x-1,y-2,3,2);
      if(l.size<.8)continue;
      ctx.fillRect(x+(flip>0?0:-3),y-3,4,2);
      ctx.fillStyle=l.burn?"#efab55":"#92ac67";
      ctx.fillRect(x+flip*2,y-4,2,1);
    }
  }
  const surface=document.getElementById("sand-canvas");
  function point(event){
    const rect=surface.getBoundingClientRect();
    return [Math.floor((event.clientX-rect.left)*width/rect.width),
            Math.floor((event.clientY-rect.top)*height/rect.height)];
  }
  surface.addEventListener("mousedown",event=>{
    if(!world || event.button!==0 || !event.isTrusted || window.UI?.state.selectedElement!==20)return;
    const start=point(event);
    gesture={start,last:start,dragged:false};
  },true);
  function extendStroke(end){
    const start=gesture.last,dx=end[0]-start[0],dy=end[1]-start[1];
    const distance=Math.hypot(dx,dy);
    if(distance<3)return;
    const size=[1,3,7,19,39][window.UI.state.size];
    const steps=Math.ceil(distance/4);
    for(let i=1;i<=steps;i++){
      const x=Math.round(start[0]+dx*i/steps),y=Math.round(start[1]+dy*i/steps);
      // Along bark, use the local outward normal. When leaving wood,
      // seed the exit point in the direction the brush actually travelled.
      views();
      if(type(...start)===7 && type(x,y)===0 && !gesture.dragged)
        paint(start[0],start[1],size,Math.atan2(dy,dx));
      paint(x,y,size);
    }
    gesture.dragged=true;
    gesture.last=end;
  }
  surface.addEventListener("mousemove",event=>{
    if(gesture && event.buttons===1)extendStroke(point(event));
  },true);
  window.addEventListener("mouseup",event=>{
    if(!gesture || event.button!==0)return;
    if(window.UI?.state.selectedElement===20){
      const end=point(event),start=gesture.start;
      extendStroke(end);
      if(!gesture.dragged)paint(start[0],start[1],[1,3,7,19,39][window.UI.state.size]);
    }
    gesture=null;
  },true);
  window.addEventListener("blur",()=>{gesture=null;});
  return {paint,step,draw,maturePreset(){
    for(const leaf of leaves){leaf.delay=0;leaf.size=1;}
    draw();
  },clear(){leaves=[];draw();},
    bind(u,m){
      world=u;memory=m;width=u.width();height=u.height();layer.width=width;layer.height=height;
      const oldPaint=u.paint.bind(u);
      u.paint=(x,y,size,id)=>{
        if(id===20){if(!gesture)paint(x,y,size);return;}
        if(id===0)leaves=leaves.filter(l=>Math.hypot(l.x-x,l.y-y)>size/2+1);
        oldPaint(x,y,size,id);
      };
      const push=u.push_undo.bind(u),pop=u.pop_undo.bind(u),flush=u.flush_undos.bind(u);
      u.push_undo=()=>{push();undo.push(leaves.map(l=>({...l})));if(undo.length>50)undo.shift();};
      u.pop_undo=()=>{pop();if(undo.length)leaves=undo.pop();};
      u.flush_undos=()=>{flush();undo.length=0;};
    }
  };
})();
