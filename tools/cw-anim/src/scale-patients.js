/* 1 little person = 100 patients. 10x8 = 80 people = 8,000. 50x50 = 2,500 people = 250,000. One camera for both. */
const G=1500;
function person(X,Y,s,c){x.fillStyle=c;x.beginPath();x.arc(X+s*.5,Y-s*.68,s*.19,0,7);x.fill();x.beginPath();x.roundRect(X+s*.2,Y-s*.46,s*.6,s*.44,[s*.24,s*.24,s*.05,s*.05]);x.fill()}
start((t)=>{const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#12324a");g.addColorStop(.55,"#3f7f8c");g.addColorStop(.78,"#f0b98a");x.fillStyle=g;x.fillRect(0,0,W,H);
 x.fillStyle="#20414a";x.fillRect(0,G,W,H-G);x.fillStyle="#2a525c";x.fillRect(0,G,W,8);
 const pan=eio(t,3,3.6),zo=eio(t,3.6,4.6),s0=mix(66,72,eio(t,0,3)),s=Math.exp(mix(Math.log(s0),Math.log(15.4),zo)),left=mix(mix(540-5*s0,540-13*s0,pan),52,zo);
 const P=(c,r)=>[left+c*s,G-r*s];
 for(let r=0;r<8;r++)for(let c=0;c<10;c++){const[X,Y]=P(c,r);person(X,Y,s,"#FFE9C9")}
 if(t>3)for(let r=0;r<50;r++)for(let c=0;c<50;c++){const[X,Y]=P(13+c,r);if(X>W||Y<-s||X<-s)continue;person(X,Y,s,r<12?"#FFB25C":"#BFE3E8")}
 T("● TRUE SCALE",60,190,34,"#fff",{f:MONO});T("1 PERSON = 100 PATIENTS",60,236,30,"#cfe5ea",{f:MONO,w:500});
 const SH={sh:"rgba(0,0,0,.55)",sb:14,sy:3},a1=1-eio(t,3.4,3.9);
 {const[X,Y]=P(5,8);T("8,000 patients",X,Y-90,64,"#fff",{al:"center",a:a1,...SH});T("one hospital, at the start",X,Y-36,38,"#fff",{al:"center",a:a1,w:500,...SH})}
 const a2=eio(t,4.6,5);T("8,000",52+5*15.4,G+62,38,"#FFE9C9",{al:"center",a:a2});T("at the start",52,G+104,30,"#cfe5ea",{a:a2,w:500});
 T("250,000 by 2031",W-52,G+62,38,"#BFE3E8",{al:"right",a:a2});T("bottom rows: 60,000 today",W-52,G+104,30,"#FFB25C",{al:"right",a:a2,w:500});
 const n=lin(t,4.6,5.6)*35;for(let i=0;i<Math.ceil(n);i++){const r=Math.floor(i/5),c=i%5,h=r===6?2:8;if(r>6)break;const[X,Y]=P(13+c*10,r*8+h);x.strokeStyle="rgba(255,255,255,.85)";x.lineWidth=2.5;x.strokeRect(X+1,Y+1,10*s-2,h*s-2)}
 const k=back(t,5.4,5.7);if(k>0){x.save();x.translate(60,560);x.scale(k,k);T("31×",0,0,250,"#fff",SH);x.restore();T("the patients the first system had",68,640,46,"#fff",{a:eio(t,5.7,6),...SH})}
});
