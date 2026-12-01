/* ---------- Chess coaching: a paid post-game review (300 chips). The engine grades every White move, then explains it. ---------- */
const CHREV_BASE=300;
const CHPN={P:'pawn',N:'knight',B:'bishop',R:'rook',Q:'queen',K:'king'};
const CHCAT=['Best','Good','Inaccuracy','Mistake','Blunder'];
const chSq=s=>'abcdefgh'[s&7]+(8-(s>>3));
function chSan(g,m,legal){
  const p=g.b[m.f],t=p[1];let s;
  if(m.cas)s=m.cas>0?'O-O':'O-O-O';
  else{
    s=t==='P'?(m.cap?'abcdefgh'[m.f&7]+'x':''):t;
    if(t!=='P'){
      const o=legal.filter(x=>x.t===m.t&&g.b[x.f]===p&&x.f!==m.f);
      if(o.length){const sf=o.some(x=>(x.f&7)===(m.f&7)),sr=o.some(x=>(x.f>>3)===(m.f>>3));s+=!sf?'abcdefgh'[m.f&7]:!sr?String(8-(m.f>>3)):chSq(m.f)}
      if(m.cap)s+='x';
    }
    s+=chSq(m.t)+(m.pr?'=Q':'');
  }
  const st=chStatus(chApply(g,m));return s+(st==='mate'?'#':st==='check'?'+':'');
}
/* quiet-position search: only captures and promotions past the horizon, so a "free" capture that loses the piece back is seen */
function chQ(g,al,be,col,dep){
  const st=(col==='w'?1:-1)*chEval(g);
  if(dep<=0||st>=be)return st;if(st>al)al=st;
  for(const m of chOrder(g,chLegal(g).filter(x=>x.cap||x.pr))){
    const v=-chQ(chApply(g,m),-be,-al,chOpp(col),dep-1);if(v>=be)return v;if(v>al)al=v;
  }
  return al;
}
function chAn(g,d,al,be,col){
  const ms=chLegal(g);
  if(!ms.length)return chAtt(g.b,chKing(g.b,g.turn),chOpp(g.turn))?-99999-d:0;
  if(d===0)return chQ(g,al,be,col,4);
  let best=-1e9;
  for(const m of chOrder(g,ms)){
    const v=-chAn(chApply(g,m),d-1,-be,-al,chOpp(col));
    if(v>best)best=v;if(v>al)al=v;if(al>=be)break;
  }
  return best;
}
/* score of every legal move for the side to move, from that side's point of view */
function chScores(g){
  const col=g.turn,legal=chLegal(g);
  return{legal,sc:legal.map(m=>[m,-chAn(chApply(g,m),2,-1e9,1e9,chOpp(col))])};
}
const chMat=(b,col)=>b.reduce((a,p)=>a+(p&&p[0]===col&&p[1]!=='K'?CHV[p[1]]:0),0);
function chReplay(mv,n){
  let g=chNew();
  for(let i=0;i<n;i++){const m=chLegal(g).find(x=>x.f===mv[i][0]&&x.t===mv[i][1]);if(!m)break;g=chApply(g,m)}
  return g;
}
/* grade the move played at position g (White to move) */
function chGrade(g,played){
  const {legal,sc}=chScores(g);
  let best=sc[0];sc.forEach(s=>{if(s[1]>best[1])best=s});
  const ps=sc.find(s=>s[0].f===played.f&&s[0].t===played.t)||sc[0],pm=ps[0],bm=best[0];
  const loss=Math.max(0,best[1]-ps[1]),same=bm.f===pm.f&&bm.t===pm.t;
  const san=chSan(g,pm,legal),bsan=chSan(g,bm,legal);
  const cat=same||loss<=12?0:loss<=45?1:loss<=110?2:loss<=280?3:4;
  const n=chApply(g,pm),why=[];let flag='';
  const mate0=best[1]>=90000,mate1=ps[1]>=90000;
  /* what the house can do back */
  let reply=null,rsan='';
  if(cat>=2&&chStatus(n)!=='mate'){
    const rl=chLegal(n);let rb=null;
    rl.forEach(r=>{const v=-chAn(chApply(n,r),1,-1e9,1e9,'w');if(!rb||v>rb[1])rb=[r,v]});
    if(rb){reply=rb[0];rsan=chSan(n,reply,rl)}
  }
  if(cat>=2){
    if(mate0&&!mate1)why.push('You had a forced checkmate here with '+bsan+'. Always look at every check and capture before you settle on a quiet move.'),flag='mate';
    if(ps[1]<=-90000)why.push('This lets the house checkmate you. Check how your king can be attacked before moving.'),flag='mated';
    if(reply&&reply.cap){
      const cp=n.b[reply.t],lost=cp?cp[1]:'P';
      if(CHV[lost]>=300||reply.t===pm.t){
        why.push('After '+san+' the house can play '+rsan+', winning your '+CHPN[lost]+'.');
        if(!flag)flag='hung';
      }
    }
    if(!why.length&&chAtt(n.b,pm.t,'b')&&!chAtt(n.b,pm.t,'w')&&g.b[pm.f][1]!=='K'){why.push('Your '+CHPN[g.b[pm.f][1]]+' on '+chSq(pm.t)+' is attacked and nothing protects it.');flag='loose'}
    const bt=g.b[bm.t];
    if(!same){
      if(bm.cap&&bt&&CHV[bt[1]]>=300&&!(pm.cap))why.push('Better was '+bsan+', winning a '+CHPN[bt[1]]+'.'),flag=flag||'miss';
      else if(!mate0)why.push('Better was '+bsan+(chStatus(chApply(g,bm))==='check'?', which also gives check.':'.'));
    }
    if(!why.length)why.push('The engine prefers '+bsan+'; this move gives up some of your advantage or position.');
  }else if(cat===1){
    why.push('A sound move'+(same?'':' (the engine slightly prefers '+bsan+')')+'.');
  }else{
    const t=g.b[pm.f][1];
    why.push(pm.cas?'Castling tucks your king away and wakes up a rook.':chStatus(n)==='mate'?'Checkmate!':pm.cap&&g.b[pm.t]?'A good capture.':(t==='N'||t==='B')&&(pm.f>>3)===7?'Developing a piece is exactly right.':chStatus(n)==='check'?'A useful check.':'The best move in the position.');
  }
  return{san,cat,loss:Math.round(Math.min(loss,2000)),best:bsan,bf:bm.f,bt:bm.t,why:why.join(' '),ev:Math.max(-900,Math.min(900,ps[1])),flag,piece:g.b[pm.f][1]};
}
/* whole-game summary and the lessons drawn from it */
function chSummary(rows,mv,res){
  const mine=rows.filter(r=>r.me),cnt=[0,0,0,0,0];mine.forEach(r=>cnt[r.cat]++);
  const avg=mine.length?mine.reduce((a,r)=>a+Math.min(r.loss,400),0)/mine.length:0;
  const acc=Math.round(100/(1+avg/120));
  const hung=mine.filter(r=>r.flag==='hung'||r.flag==='loose').length,mates=mine.filter(r=>r.flag==='mate').length,miss=mine.filter(r=>r.flag==='miss').length;
  const L=[];
  if(hung)L.push('You left material hanging '+hung+(hung>1?' times':' time')+'. Before every move, ask: what does my opponent attack after this, and is each of my pieces protected?');
  if(mates)L.push('You missed a forced checkmate. When the opponent king looks exposed, list every check first, then every capture.');
  if(miss)L.push('You passed up a free piece '+miss+(miss>1?' times':' time')+'. Scan for undefended enemy pieces each turn.');
  const g20=chReplay(mv,Math.min(mv.length,24));
  const back=[56,57,58,61,62,63].filter(s=>g20.b[s]&&(g20.b[s][0]==='w')&&(g20.b[s][1]==='N'||g20.b[s][1]==='B')).length;
  if(back>=2)L.push('By move 12 you still had '+back+' minor pieces at home. Develop knights and bishops early and castle.');
  const kcast=g20.cs.wK||g20.cs.wQ;
  if(mv.length>=24&&kcast&&g20.b[60]==='wK')L.push('Your king was still in the middle of the board at move 12. Castling early keeps it safe.');
  const qm=mine.slice(0,8).filter(r=>r.piece==='Q').length;
  if(qm>=3)L.push('You moved your queen a lot in the opening. Bring out minor pieces first; an early queen is a target.');
  if(!L.length)L.push(cnt[3]+cnt[4]===0?'Clean game. To keep improving, play the harder opponent and study how it converts small advantages.':'Keep checking each move for tactics, then compare it with your plan.');
  const worst=mine.slice().sort((a,b)=>b.loss-a.loss).filter(r=>r.cat>=2).slice(0,3).map(r=>r.ply);
  return{cnt,acc,lessons:L.slice(0,4),worst,res};
}
let chRevView=-1,chRevRun=false;
function chRevText(ch){
  const r=ch.rev;return r.mv.map((m,i)=>{const a=r.a&&r.a.rows[i];return(i%2?'':(i/2+1)+'. ')+(a?a.san:'?')}).join(' ');
}
async function chReviewRun(){
  const ch=S.chess,rev=ch.rev;if(!rev||chRevRun||rev.a)return;
  chRevRun=true;const rows=[],n=rev.mv.length;let g=chNew();
  const bar=$('#chRevBar');
  for(let i=0;i<n;i++){
    await new Promise(r=>setTimeout(r,0));
    const m=rev.mv[i],legal=chLegal(g),mm=legal.find(x=>x.f===m[0]&&x.t===m[1]);if(!mm)break;
    if(i%2===0){const r=chGrade(g,mm);r.me=1;r.ply=i;rows.push(r)}
    else rows.push({me:0,ply:i,san:chSan(g,mm,legal),cat:0,loss:0,best:'',bf:-1,bt:-1,why:'The house replied.',ev:0,flag:'',piece:g.b[mm.f][1]});
    g=chApply(g,mm);
    if(bar)bar.style.width=Math.round((i+1)/n*100)+'%';
  }
  rev.a={rows,sum:chSummary(rows,rev.mv,rev.res)};
  chRevRun=false;touch();flush();chRevRender();
}
function chRevSave(res){
  const ch=S.chess;
  if(ch.mv&&ch.mv.length>=2)ch.rev={mv:ch.mv.slice(),res,lv:ch.lv||0,paid:0,a:null,cost:chNice(CHREV_BASE*chScale())};else ch.rev=null;
}
function chRevRender(){
  const ch=S.chess,box=$('#chRev');if(!box)return;
  const rev=ch&&ch.rev;
  if(!rev||ch.live||chView==='drills'||chView==='drill'&&!(ch.g&&!chPicking)){box.hidden=true;return}
  if(!rev.cost)rev.cost=chNice(CHREV_BASE*chScale());
  box.hidden=false;
  const RS={win:'You won',loss:'You lost',draw:'Draw',resign:'You resigned'}[rev.res]||'Last game';
  const head='<h3 style="margin:0 0 6px">Game review &middot; '+RS+' &middot; '+Math.ceil(rev.mv.length/2)+' moves</h3>';
  if(!rev.paid){
    box.innerHTML=head+'<p style="margin:0 0 10px">Get a coach to go through your whole game: every one of your moves is graded from <b>Best</b> to <b>Blunder</b>, with what went wrong, a better move to try, and the lessons to take away. Reopen it free any time until you play your next game.</p><button id="chRevBuy" class="btn primary"'+(Math.floor(S.chips)>=rev.cost?'':' disabled')+'>Review my game &middot; '+fmt(rev.cost)+' chips</button>';
    return;
  }
  if(!rev.a){
    box.innerHTML=head+'<p style="margin:0 0 8px">The coach is studying your game...</p><div style="height:12px;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden"><i id="chRevBar" style="display:block;height:100%;width:0;background:#ffc21a"></i></div>';
    chReviewRun();return;
  }
  const a=rev.a,sm=a.sum,col=['#1fae5a','#6cc24a','#f2b705','#f0782a','#e0344f'];
  let h=head+'<div class="row" style="gap:8px;flex-wrap:wrap;margin:6px 0">'+
   '<span class="chpill" style="background:#ffc21a;color:#3a2400">Accuracy '+sm.acc+'%</span>'+
   CHCAT.map((c,i)=>'<span class="chpill" style="background:'+col[i]+'">'+sm.cnt[i]+' '+c+'</span>').join('')+'</div>';
  /* evaluation after each of your moves */
  const rows=a.rows.filter(r=>r.me);
  if(rows.length>1){
    const W=300,H=60,pts=rows.map((r,i)=>(i/(rows.length-1)*W).toFixed(1)+','+(H/2-r.ev/900*H/2).toFixed(1)).join(' ');
    h+='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;max-width:560px;height:70px;background:rgba(255,255,255,.12);border-radius:8px" role="img" aria-label="Position evaluation across the game, up is better for you"><line x1="0" x2="'+W+'" y1="'+H/2+'" y2="'+H/2+'" stroke="rgba(255,255,255,.5)" stroke-dasharray="3 3"/><polyline fill="none" stroke="#ffc21a" stroke-width="2.5" points="'+pts+'"/></svg><div style="font-size:12px;opacity:.8;margin-bottom:8px">Your position after each of your moves (higher is better for you).</div>';
  }
  h+='<h4 style="margin:10px 0 4px">What to work on</h4><ul style="margin:0 0 10px;padding-left:20px">'+sm.lessons.map(l=>'<li style="margin-bottom:4px">'+l+'</li>').join('')+'</ul>';
  if(sm.worst.length)h+='<div style="margin-bottom:8px">Biggest turning points: '+sm.worst.map(p=>'<button class="btn sm" data-rv="'+p+'">Move '+(p/2+1)+'</button>').join(' ')+'</div>';
  h+='<div id="chCoach"></div>';
  h+='<h4 style="margin:10px 0 4px">Move by move <span style="font-weight:400;font-size:13px">(tap a move to see the board)</span></h4><div class="chmoves">'+
   a.rows.map(r=>r.me?'<button class="chmv" data-rv="'+r.ply+'" style="border-color:'+col[r.cat]+'"><span style="color:'+col[r.cat]+'">&#9679;</span> '+(r.ply/2+1)+'. '+r.san+'</button>':'<span class="chmv ho">'+r.san+'</span>').join('')+'</div>';
  h+='<div id="chRevDetail"></div>';
  box.innerHTML=h;
  chRevCoachRender();
  if(chRevView>=0)chRevShow(chRevView);
}
function chRevShow(p){
  chRevView=p;const rev=S.chess.rev,r=rev.a.rows[p],el=$('#chRevDetail');if(!el||!r)return;
  const g=chReplay(rev.mv,p),g2=chReplay(rev.mv,p+1),col=['#1fae5a','#6cc24a','#f2b705','#f0782a','#e0344f'];
  let h='<div class="chrevbox"><div><div class="chboard" style="width:min(100%,300px)">';
  for(let s=0;s<64;s++){
    const pc=g2.b[s],rr=s>>3,c=s&7;
    const hi=r.me&&r.cat>=2&&(s===r.bf||s===r.bt)?' cap':'';
    h+='<div class="chsq '+((rr+c)%2?'d':'l')+(g2.last&&(g2.last[0]===s||g2.last[1]===s)?' last':'')+hi+'" style="cursor:default">'+(pc?'<span class="'+(pc[0]==='w'?'chw':'chb')+'">'+CHG[pc[1]]+'</span>':'')+'</div>';
  }
  h+='</div><div style="font-size:12px;opacity:.8">Board after the move. Red rings mark the engine&rsquo;s better move.</div></div><div style="min-width:0;flex:1 1 200px"><b style="font-size:18px">'+(p/2+1)+'. '+r.san+'</b> <span class="chpill" style="background:'+col[r.cat]+'">'+CHCAT[r.cat]+'</span><p style="margin:8px 0">'+r.why+'</p>'+(r.me&&r.cat>=2?'<p style="margin:0;opacity:.85">'+(r.loss>=1000?'This swung the game hugely.':'Cost you about '+(r.loss/100).toFixed(1)+' pawns of advantage.')+'</p>':'')+'</div></div>';
  el.innerHTML=h;
}
/* optional written lesson from Claude, when this page is allowed to ask */
function chRevCoachRender(){
  const el=$('#chCoach');if(!el)return;const a=S.chess.rev.a;
  if(a.coach){
    el.innerHTML='<h4 style="margin:10px 0 4px">Your coach&rsquo;s lesson</h4><div id="chCoachTxt" class="chcoach"></div>';
    const t=$('#chCoachTxt');a.coach.split(/\n{2,}/).forEach(p=>{const d=document.createElement('p');d.style.margin='0 0 8px';d.textContent=p;t.appendChild(d)});
    return;
  }
  if(window.claude&&window.claude.use)el.innerHTML='<button id="chCoachBtn" class="btn sm">Add a written lesson from Claude (included)</button> <span id="chCoachMsg" style="font-size:13px"></span>';
}
async function chCoachAsk(){
  const a=S.chess.rev.a,msg=$('#chCoachMsg'),btn=$('#chCoachBtn');if(btn)btn.disabled=true;if(msg)msg.textContent='Writing your lesson...';
  try{
    const sm=await window.claude.use('sample');if(!sm)throw 0;
    const col=['best','good','inaccuracy','mistake','blunder'];
    const lines=a.rows.filter(r=>r.me).map(r=>(r.ply/2+1)+'. '+r.san+' ['+col[r.cat]+(r.cat>=2?'; better '+r.best+'; '+r.why:'')+']').join('\n');
    const p='You are a friendly chess coach for a beginner who played White against a weak engine. Here is the game and an engine\'s grade for each White move:\n\n'+chRevText(S.chess)+'\n\nGrades:\n'+lines+'\n\nAccuracy: '+a.sum.acc+'%. Write a short lesson in plain text, no markdown: 1) a two-sentence summary of how the game went, 2) the two or three most important things to improve, each with a concrete example from this game, 3) one simple habit to practice next game. Under 220 words.';
    const r=await sm(p,{modelTier:'default',cache:false});
    a.coach=String(r.text||'').replace(/[*#`]/g,'').trim();touch();flush();chRevCoachRender();
  }catch(e){if(msg)msg.textContent='The coach could not be reached right now. The review above still stands.';if(btn)btn.disabled=false}
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t.closest||!t.closest('#chRev'))return;
  if(t.closest('#chRevBuy')){
    const ch=S.chess;if(!ch.rev||ch.rev.paid)return;
    if(Math.floor(S.chips)<ch.rev.cost){toast('A game review costs '+fmt(ch.rev.cost)+' chips');return}
    spend(ch.rev.cost,'ch');ch.rev.paid=1;touch();flush();chRevRender();return;
  }
  if(t.closest('#chCoachBtn')){chCoachAsk();return}
  const rv=t.closest('[data-rv]');if(rv){chRevShow(+rv.dataset.rv)}
});
