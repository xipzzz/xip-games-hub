function garden(){
const w=innerWidth,h=innerHeight;
let seed=126,rand=()=>((seed=seed*16807%2147483647)/2147483647);
let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'"><defs><g id="cloud" fill="#ffffff"><rect x="-125" width="250" height="50" rx="25"/><circle cx="-55" r="42"/><circle cy="-14" r="60"/><circle cx="63" r="35"/></g><g id="spark"><path d="M0-22Q2-2 16 0Q2 2 0 22Q-2 2-16 0Q-2-2 0-22" /></g><g id="bloom">';
for(let i=0;i<6;i++)s+='<ellipse cy="-14" rx="8.5" ry="12" transform="rotate('+i*60+')"/>';
s+='<circle r="8" fill="#ffc33b"/></g></defs>';
function put(id,x,y,z,col,opacity=1){s+='<use href="#'+id+'" transform="translate('+x+' '+y+') scale('+z+')" fill="'+col+'" opacity="'+opacity+'"/>'}
for(let i=0;i<6;i++)put('cloud',w*[.03,.93,.2,.77,.09,.99][i],h*[.3,.19,.55,.67,.72,.48][i],Math.min(w/900,1.6)*[1.8,1.3,.71,1,1.9,1.15][i],'white',.67);
for(let i=0;i<w/27;i++)put('spark',w*rand(),h*.8*rand(),.18+rand()*.58,i%3?'white':'#fff89c');
for(let i=0;i<3;i++){
let y=h*(.82+i*.068),a=i%2?h*.16:-h*.14;
s+='<path fill="'+['#b2e6c1','#8bdac1','#68cbb1'][i]+'" d="M0 '+y+'q'+w/4+' '+a+' '+w/2+' 0t'+w/2+' 0V'+h+'H0Z"/>';
}
for(let i=0;i<w/11;i++){
let x=rand()*w,y=h-(.1+.9*Math.abs(x/w-.5)*2)*rand()*h*.122;
put('bloom',x,y,.15+rand()*.68,['#fff','#fff','#ffaacc','#ffdf7d'][i%4]);
}
document.getElementById('world').innerHTML=s+'</svg>';
}
garden();window.addEventListener('resize',garden);
