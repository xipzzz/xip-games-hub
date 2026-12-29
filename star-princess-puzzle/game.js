const el=id=>document.getElementById(id),board=el('board'),tip=el('tip'),see=el('see'),party=el('party');
const names=['皇冠','魔法棒','小白兔','小白花'],where=['左上','右上','左下','右下'];
let order=[0,1,3,2],selected=-1,won=false,peek=false,drag=null,round=0;
const tiles=names.map((name,i)=>{
 const b=document.createElement('button');
 b.className='tile';b.style.backgroundPosition=(i%2*100)+'% '+(i>>1)*100+'%';
 board.appendChild(b);
 b.onpointerdown=e=>{
  if(won||peek||drag||e.button!==0)return;
  b.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,i,x:e.clientX,y:e.clientY,moved:false};
 };
 b.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  let x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(x,y)<12)return;
  drag.moved=true;b.classList.add('drag');b.style.transform='translate('+x+'px,'+y+'px) scale(.91)';
  tiles.forEach((t,j)=>t.classList.toggle('over',j===target(e)&&j!==i));
 };
 b.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  let j=target(e),m=drag.moved;cancel();
  if(!m)pick(i);else if(j>=0&&j!==i)swap(i,j);
 };
 b.onlostpointercapture=b.onpointercancel=e=>{if(drag?.id===e.pointerId)cancel()};
 b.onclick=e=>{if(e.detail===0)pick(i)};
 return b;
});
function target(e){
 let r=board.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 return x<0||x>=1||y<0||y>=1?-1:order[Math.floor(x*2)+2*Math.floor(y*2)];
}
function cancel(){drag=null;tiles.forEach(b=>{b.style.transform='';b.classList.remove('drag','over')})}
function draw(){
 board.classList.toggle('finished',won);board.classList.toggle('peek',peek);
 tiles.forEach((b,i)=>{
  let pos=order.indexOf(i);b.style.left=(pos%2)*50+'%';b.style.top=(pos>>1)*50+'%';
  b.classList.toggle('chosen',selected===i);b.setAttribute('aria-pressed',i===selected);b.setAttribute('aria-label',where[pos]+'，'+names[i]);b.disabled=won||peek;
 });
 see.querySelector('span').textContent=peek?'回到拼图':'看原图';see.setAttribute('aria-pressed',peek);
 tip.textContent=peek?'记住小白兔在哪里哦！':won?'拼好啦！你真棒！':selected<0?'点两块拼图，让它们换位置吧！':'再点一块，换一换！';
}
function pick(i){
 if(won||peek)return;
 if(selected<0||selected===i){selected=i===selected?-1:i;draw()}else swap(selected,i)
}
function swap(i,j){
 let a=order.indexOf(i),b=order.indexOf(j);
 [order[a],order[b]]=[order[b],order[a]];selected=-1;
 won=order.every((n,k)=>n===k);draw();
 if(won)celebrate();
}
function celebrate(){
 for(let i=0;i<55;i++){
  const c=document.createElement('i');c.textContent=i%3?'★':'♥';c.style.cssText='left:'+Math.random()*100+'%;--drift:'+(Math.random()*160-80)+'px;color:'+['#ffb820','#fa69a4','#a078fd','#fff'][i%4]+';font-size:'+(14+Math.random()*25)+'px;animation-delay:'+Math.random()*1.3+'s';party.append(c);c.onanimationend=()=>c.remove()
 }
}
el('picture').onclick=see.onclick=()=>{cancel();peek=!peek;draw()};
el('again').onclick=()=>{
 cancel();party.replaceChildren();selected=-1;won=peek=false;
 const rounds=[[0,1,3,2],[2,1,0,3],[1,0,3,2],[3,2,1,0],[2,3,0,1],[0,3,1,2],[1,2,3,0]];
 do{round=(round+1)%rounds.length}while(rounds[round].join()===order.join());
 order=rounds[round].slice();draw();
};
document.onkeydown=e=>{if(e.key==='Escape'){peek=false;selected=-1;cancel();draw()}};
draw();
