// shared bits for the inside pages: the pixel imp, the badge and the buddy with a speech bubble
(()=>{
const PAL={k:'#2a1638',p:'#ff5470',y:'#ffc94a',c:'#ff8fa3',w:'#ffffff',b:'#2ec4b6',d:'#d99a17'};
const IMP=['.k............k.','kpk..........kpk','kppk.kkkkkk.kppk','.kppkyyyyyykppk.','..kyyyyyyyyyyk..','.kyyyyyyyyyyyyk.','.kyykkyyyykkyyk.','kyccyyyyyyyyccyk','kyykwwwwwwwwkyyk','kyyykwwwwwwkyyyk','.kyyykkkkkkyyyk.','..kyyyyyyyyyyk..','...kkkkkkkkkk...','....kbbbbbbk....','...kbbbbbbbbk...','...kbkbbbbkbk...','....kbbbbbbk....','....kbbkkbbk....','....kkk..kkk....','................'];
const BLINK=IMP.slice();BLINK[6]='.kyyyyyyyyyyyyk.';BLINK[7]=[...IMP[7]].map((c,i)=>[4,5,10,11].includes(i)?'k':c).join('');
const STEP=IMP.slice();STEP[17]='....kbbk.kbbk...';STEP[18]='...kkk....kkk...';
function spr(ctx,map,ox=0,oy=0,s=1,pal=PAL){map.forEach((r,y)=>{for(let x=0;x<r.length;x++){const c=r[x];if(c!=='.'){ctx.fillStyle=pal[c];ctx.fillRect(ox+x*s,oy+y*s,s,s)}}})}
function draw(cv,map){const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);spr(c,map)}
window.LM={PAL,IMP,BLINK,STEP,spr,draw};
const b=document.getElementById('bimp');if(b)draw(b,IMP);
document.querySelectorAll('canvas[data-imp]').forEach(cv=>draw(cv,IMP));
const yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();
const m=document.getElementById('mimp');
if(m){let t0=performance.now();(function f(n){const t=(n-t0)/1000;draw(m,(t%4)<.12?BLINK:IMP);m.style.transform=`translateY(${(t*2|0)%2?-2:0}px)`;requestAnimationFrame(f)})(t0)}
})();
