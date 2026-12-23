const W=1080,H=1920,LEN=8,HOLD=1.5,Q=new URLSearchParams(location.search);
const cv=document.getElementById("c"),x=cv.getContext("2d");
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lin=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;
const eio=(t,a,b)=>{const k=lin(t,a,b);return k*k*(3-2*k)},back=(t,a,b)=>{const k=lin(t,a,b)-1;return k<=-1?0:1+2.7*k*k*k+1.7*k*k};
const GRO='"Bricolage Grotesque","Segoe UI",sans-serif',MONO='"JetBrains Mono",Consolas,monospace';
function T(s,X,Y,size,col,o={}){x.save();x.globalAlpha*=o.a??1;x.font=`${o.w||700} ${size}px ${o.f||GRO}`;x.textAlign=o.al||"left";x.textBaseline=o.b||"alphabetic";if(o.sh){x.shadowColor=o.sh;x.shadowBlur=o.sb||18;x.shadowOffsetY=o.sy||0}if(o.st){x.lineJoin="round";x.lineWidth=o.sw||16;x.strokeStyle=o.st;x.strokeText(s,X,Y)}x.fillStyle=col;x.fillText(s,X,Y);x.restore();}
const tw=(s,size,f=GRO,w=700)=>{x.font=`${w} ${size}px ${f}`;return x.measureText(s).width};
function RR(X,Y,w,h,r,fill,stroke,lw=4){x.beginPath();x.roundRect(X,Y,Math.max(0,w),h,Math.min(r,Math.max(0,w)/2,h/2));if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=lw;x.stroke()}}
function C(X,Y,r,fill,stroke,lw=4){x.beginPath();x.arc(X,Y,Math.max(0,r),0,7);if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=lw;x.stroke()}}
const rnd=(i)=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s)};
/* words pop in one by one; parts=[[word,colour],...] */
function words(parts,X,Y,size,t,t0,gap=.13,lines=1080-X-60){let cx=X,cy=Y;parts.forEach(([w,c],i)=>{const k=back(t,t0+i*gap,t0+i*gap+.2),wd=tw(w+" ",size);if(cx+wd>X+lines){cx=X;cy+=size*1.2}if(k>0){x.save();x.translate(cx+wd/2,cy);x.scale(k,k);T(w,-wd/2,0,size,c||"#fff",{sh:"rgba(20,8,50,.75)",sb:10,sy:5});x.restore()}cx+=wd})}
function start(draw){
  window.seek=(t)=>{x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.clearRect(0,0,W,H);draw(cl(t,0,LEN))};
  /* ?embed: the blank strips above and below the picture are cropped off, and it always plays */
  const E=Q.has("embed"),fit=()=>{const s=E?innerWidth/W:Math.min(innerWidth/W,innerHeight/H);document.getElementById("stage").style.transform=`translate(-50%,-50%) scale(${s})${E?" translateY(30px)":""}`};addEventListener("resize",fit);fit();
  let run=!Q.has("t")&&(E||!matchMedia("(prefers-reduced-motion: reduce)").matches),at=Q.has("t")?+Q.get("t"):(run?0:LEN),last=null;
  const f=(n)=>{if(run){if(last!=null)at=(at+Math.min(.1,(n-last)/1000))%(LEN+HOLD);seek(at)}last=n;requestAnimationFrame(f)};
  let user=false;cv.addEventListener("click",()=>{run=!run;user=!run});
  /* the CW tab calls this as the clip scrolls in and out of view; a clip the reader paused stays paused */
  window.cwPlay=(on)=>{if(!on)run=false;else if(!user)run=true};
  Promise.race([Promise.all([document.fonts.load(`700 40px "Bricolage Grotesque"`),document.fonts.load(`700 40px "JetBrains Mono"`)]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>{seek(at);window.ready=1;requestAnimationFrame(f)});
}
