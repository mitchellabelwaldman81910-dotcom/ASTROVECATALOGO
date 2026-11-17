/* NO EDITAR: quita el fondo blanco de las fotos de perfumes (solo el que toca los bordes) */
(function(){
var C={},OUT={},Q=[],busy=false;
function cut(im){
 var w=im.naturalWidth,hh=im.naturalHeight,s=Math.min(1,800/Math.max(w,hh)),W=Math.round(w*s),H=Math.round(hh*s);
 var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');x.drawImage(im,0,0,W,H);
 var D=x.getImageData(0,0,W,H),p=D.data;
 var ok=[0,W-1,(H-1)*W,(H-1)*W+W-1].every(function(k){var i=k*4;return p[i+3]<20||Math.min(p[i],p[i+1],p[i+2])>=238});
 if(!ok)return null;
 var N=W*H,seen=new Uint8Array(N),st=new Int32Array(N*2+8),sp=0,k,i,mn,LB=/light-blue/.test(im.src),T=LB?252:234,SP=LB?6:14;
 function bg(k){var i=k*4;if(p[i+3]<20)return true;var a=Math.min(p[i],p[i+1],p[i+2]),b=Math.max(p[i],p[i+1],p[i+2]);return a>=T&&b-a<=SP}
 for(k=0;k<W;k++){st[sp++]=k;st[sp++]=(H-1)*W+k}
 for(k=0;k<H;k++){st[sp++]=k*W;st[sp++]=k*W+W-1}
 while(sp>0){k=st[--sp];if(seen[k]||!bg(k))continue;seen[k]=1;var cx=k%W;
  if(cx>0&&!seen[k-1])st[sp++]=k-1;if(cx<W-1&&!seen[k+1])st[sp++]=k+1;
  if(k>=W&&!seen[k-W])st[sp++]=k-W;if(k<N-W&&!seen[k+W])st[sp++]=k+W}
 for(k=0;k<N;k++){
  if(seen[k]){p[k*4+3]=0;continue}
  var c2=k%W;
  if((c2>0&&seen[k-1])||(c2<W-1&&seen[k+1])||(k>=W&&seen[k-W])||(k<N-W&&seen[k+W])){
   i=k*4;mn=Math.min(p[i],p[i+1],p[i+2]);if(!LB&&mn>200)p[i+3]=Math.round(255*Math.min(1,(255-mn)/55))}
 }
 x.putImageData(D,0,0);return c.toDataURL('image/png');
}
function apply(im,u){OUT[u]=1;im.dataset.cut='1';im.dataset.clean='1';if(im.src!==u)im.src=u}
function near(im){var r=im.getBoundingClientRect();return r.bottom>-800&&r.top<innerHeight+800}
function run(){
 if(busy)return;var im=Q.shift();if(!im)return;busy=true;
 setTimeout(function(){
  try{if(im.isConnected&&!im.dataset.cut&&im.naturalWidth){var key=im.src;if(C[key]===undefined)C[key]=cut(im);if(C[key])apply(im,C[key])}}catch(e){}
  busy=false;run();
 },20);
}
function take(im){
 if(im.dataset.cut||OUT[im.src])return;var key=im.src;
 if(C[key]){apply(im,C[key]);return}
 if(C[key]===null)return;
 if(!im.complete||!im.naturalWidth){if(!im.dataset.wl){im.dataset.wl='1';im.addEventListener('load',function(){take(im)},{once:true})}return}
 if(Q.indexOf(im)<0){if(near(im))Q.unshift(im);else Q.push(im);run()}
}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)take(e.target)})},{rootMargin:'800px'});
function scan(){document.querySelectorAll('.ph img').forEach(function(im){if(!im.dataset.io){im.dataset.io='1';io.observe(im)}else if(!im.dataset.cut)take(im)})}
document.addEventListener('load',function(e){var t=e.target;if(!t||t.tagName!=='IMG'||!t.closest||!t.closest('.ph')||OUT[t.src])return;t.dataset.cut='';take(t)},true);
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
scan();
})();
