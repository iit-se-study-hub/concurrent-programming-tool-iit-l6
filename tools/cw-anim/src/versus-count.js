/* Final numbers are one real run (Java 21, 250,000 virtual threads): count++ 249,923, incrementAndGet() 250,000. */
const N=250000,LOST=77,O="#FF8A2B",RED="#FF5D5D",fmt=(n)=>Math.round(n).toLocaleString("en-US");
function L(...p){x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.stroke()}
function man(X,Y,dir,reach,name){x.strokeStyle="#fff";x.lineWidth=13;x.lineCap=x.lineJoin="round";const b=Math.sin(reach*3)*3;
 L(X,Y-150+b,X,Y-60);L(X,Y-60,X-32,Y);L(X,Y-60,X+32,Y);const k=reach;L(X,Y-130+b,X+dir*mix(34,60,k),Y-mix(95,150,k),X+dir*mix(58,112,k),Y-mix(70,185,k));L(X,Y-130+b,X-dir*36,Y-92);C(X,Y-192+b,42,"#0b0b0d","#fff",13);C(X+dir*14,Y-196+b,5,"#fff");T(name,X,Y+48,30,"#9a9aa6",{al:"center",f:MONO})}
function half(y0,title,num,col,mode,t,big){
 T(title,60,y0+80,big?66:78,"#fff",{f:big?GRO:GRO});T(fmt(num),54,y0+(big?245:225),big?178:140,col,big?{sh:"#ff7a1a",sb:mix(18,60,lin(t,6.5,7))}:{});T("COUNTED",62,y0+(big?300:278),32,"#9a9aa6",{f:MONO});
 const gy=y0+(big?690:626),bx=540;x.strokeStyle="#33333c";x.lineWidth=5;L(130,gy+4,950,gy+4);
 const cyc=(t*1.5)%1,go=t<6.5;let ra,rb;
 if(mode==="race"){ra=rb=go?Math.sin(Math.PI*cl(cyc/.8)):.3}else{ra=go?Math.sin(Math.PI*cl(cyc/.45)):.3;rb=go?Math.sin(Math.PI*cl((cyc-.5)/.45)):.3}
 RR(bx-125,gy-320,250,200,18,"#17171c","#fff",9);x.strokeStyle="#fff";x.lineWidth=9;L(bx-60,gy-120,bx-85,gy);L(bx+60,gy-120,bx+85,gy);
 man(300,gy,1,ra,"Thread A");man(780,gy,-1,rb,"Thread B");
 const wr=(s,X,k,c)=>{if(k>0)T(s,X,gy-175,62,c,{al:"center",f:MONO,a:k})};
 if(mode==="race"){const on=go?cl((cyc-.2)/.15):1;T("was 41",bx,gy-272,34,"#8d8d9b",{al:"center",f:MONO});wr("42",bx-55,on,"#fff");wr("42",bx+55,on,RED);
  if(go&&cyc>.35){const k=(cyc-.35)/.65;T("+1",bx-60,gy-345-k*50,44,"#fff",{al:"center",a:1-k});T("+1",bx+60,gy-345-k*50,44,RED,{al:"center",a:1-k});x.save();x.globalAlpha=1-k;x.strokeStyle=RED;x.lineWidth=7;L(bx+22,gy-360-k*50,bx+98,gy-360-k*50);x.restore()}}
 else{T("was 41",bx,gy-272,34,"#8d8d9b",{al:"center",f:MONO});wr("42",bx-55,go?cl((cyc-.15)/.1):1,O);wr("43",bx+55,go?cl((cyc-.65)/.1):1,O);
  if(go){for(const [s,X] of [[.2,-60],[.7,60]]){const k=(cyc-s)/.3;if(k>0&&k<1)T("+1",bx+X,gy-345-k*50,44,O,{al:"center",a:1-k})}}}}
start((t)=>{x.fillStyle="#0b0b0d";x.fillRect(0,0,W,H);const p=lin(t,0,6.5)**2,n=Math.round(N*p),lost=Math.floor(LOST*p);
 half(120,"count++",n-lost,"#fff","race",t,false);half(865,"incrementAndGet()",n,O,"cas",t,true);
 x.fillStyle="#33333c";x.fillRect(0,848,W,5);const s=`VS | BOOKING ${fmt(n)}`,w=tw(s,34,MONO)+70;RR(540-w/2,815,w,70,35,"#fff");T(s,540,862,34,"#0b0b0d",{al:"center",f:MONO});
 const k=back(t,6.5,6.9);if(k>0){x.save();x.translate(850,325);x.scale(k,k);RR(-165,-52,330,104,52,RED);T(LOST+" lost",0,19,58,"#0b0b0d",{al:"center"});x.restore();
  const q=lin(t,6.5,7);x.strokeStyle=O;x.lineWidth=8;x.lineCap="round";x.beginPath();for(let i=0;i<=80*q;i++){const a=-2.6+i/80*7.4,r=1+.05*Math.sin(i*.5);const X=430+430*r*Math.cos(a),Y=1060+84*r*Math.sin(a);i?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke();
  T("0 lost",1000,1250,46,O,{al:"right",a:q})}
 T("Same 250,000 bookings, one real run in Java 21.",540,1655,33,"#9a9aa6",{al:"center",w:500});T("The number lost changes every run (8 to 77 in five tries).",540,1702,33,"#9a9aa6",{al:"center",w:500});
});
