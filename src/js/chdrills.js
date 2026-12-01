/* ---------- Chess drills: one-move lessons that teach the basics and build intuition. Each costs chips and is never refunded. ---------- */
const chSqi=n=>'abcdefgh'.indexOf(n[0])+(8-+n[1])*8;
function chFen(f){
  const a=f.split(' '),b=[];
  a[0].split('/').forEach(r=>{for(const c of r){if(/\d/.test(c))for(let i=0;i<+c;i++)b.push(null);else b.push((c===c.toUpperCase()?'w':'b')+c.toUpperCase())}});
  const cs=a[2]||'-';
  return{b,turn:a[1]||'w',cs:{wK:+/K/.test(cs),wQ:+/Q/.test(cs),bK:+/k/.test(cs),bQ:+/q/.test(cs)},ep:a[3]&&a[3]!=='-'?chSqi(a[3]):-1,half:0,last:null};
}
const DR=[
 {t:'Open with the center',lesson:'The first moves of a game: grab space in the middle. Pawns on e4 or d4 open lines for your bishops and queen and give your pieces room.',
  fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',ok:['e2e4','d2d4','c2c4','g1f3'],
  hint:'Move a center pawn two squares, or bring out a knight toward the center.',why:'Central pawns and knights fight for the four middle squares. Whoever controls the center has an easier game.'},
 {t:'Take the free piece',lesson:'Before anything else each turn, ask: is anything of theirs undefended? A piece nobody protects can simply be taken.',
  fen:'6k1/5ppp/8/4b3/2N5/8/5PPP/6K1 w - - 0 1',ok:['c4e5'],hint:'Look at the black bishop. Can anything of black\'s recapture on that square? Your knight can reach it.',why:'Knights jump in an L. The bishop on e5 had no defender, so Nxe5 wins a whole piece for nothing.'},
 {t:'Defended or loose?',lesson:'Not every capture is good. Capturing a piece that is protected usually loses your piece back. Pick the loose one.',
  fen:'6k1/5ppp/4p3/3n4/b7/8/5PPP/3Q2K1 w - - 0 1',ok:['d1a4'],hint:'Your queen is attacked by the bishop too. The knight on d5 is guarded by a pawn. The bishop is guarded by nothing.',why:'Qxd5 would lose the queen to exd5. Qxa4 takes the unprotected bishop and escapes the attack in one move.'},
 {t:'Get your queen to safety',lesson:'A piece that is attacked by something cheaper has to move, or be defended. Never leave your queen where a pawn or knight can take her.',
  fen:'6k1/5ppp/2n5/4p3/3Q4/8/5PPP/6K1 w - - 0 1',kind:'safe',hint:'Your queen is attacked twice. Find a square that nothing of black\'s attacks. Careful: grabbing the e5 pawn loses the queen to the knight.',why:'Always check the squares around your destination: is it attacked by a pawn, a knight or a bishop?'},
 {t:'Castle to safety',lesson:'Castling does two jobs: it tucks your king behind pawns and brings a rook into play. Do it early.',
  fen:'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',ok:['e1g1'],hint:'Move the king two squares toward the rook on h1.',why:'The king hops two squares and the rook jumps over it. It only works if neither has moved and nothing attacks the squares between.'},
 {t:'Back-rank checkmate',lesson:'A king hemmed in by its own pawns can be mated on the back row. Remember this for both sides: give your own king breathing room.',
  fen:'6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',ok:['a1a8'],hint:'The black king has no escape squares. One rook move delivers check along the 8th rank.',why:'Ra8 is checkmate: the pawns on f7, g7 and h7 block the king in, and nothing can block or capture the rook.'},
 {t:'Promote the pawn',lesson:'A pawn that reaches the far end of the board becomes a queen. Passed pawns are strong because nothing can stop them.',
  fen:'7k/P7/8/8/8/8/8/6K1 w - - 0 1',ok:['a7a8'],hint:'Push the pawn forward one square.',why:'Pawns promote on the last rank, nearly always to a queen. Here it even gives check.'},
 {t:'The knight fork',lesson:'A fork is one piece attacking two enemy pieces at once. Knights are the best forkers because nothing can block their jump.',
  fen:'r3k3/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1',ok:['d5c7'],hint:'Find the square from which the knight attacks both the king and the rook.',why:'Nc7+ checks the king and attacks the rook on a8. Black must save the king, and you take the rook.'},
 {t:'Skewer the king',lesson:'A skewer is a pin in reverse: attack the more valuable piece, it has to move, and you win what stands behind it.',
  fen:'q3k3/5pp1/8/8/8/8/5PP1/6KR w - - 0 1',ok:['h1h8'],hint:'Use the open h-file to check the king along the back rank. What stands behind it?',why:'Rh8+ forces the king off the rank, and then the rook takes the queen on a8.'},
 {t:'Scholar\'s mate',lesson:'Beginners fall for a quick attack on f7, the weakest point near the king. Spot it so it never happens to you, and use it against opponents who forget.',
  fen:'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',ok:['h5f7'],hint:'Your queen and bishop both aim at the pawn on f7.',why:'Qxf7 is protected by the bishop on c4, so the king cannot take it, and it has no flight square.'},
 {t:'En passant',lesson:'A special pawn capture: if an enemy pawn jumps two squares and lands beside your pawn, you may capture it as if it had moved one square, but only right away.',
  fen:'4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',ok:['e5d6'],hint:'Black\'s pawn just moved d7 to d5. Capture it diagonally, onto the square it skipped.',why:'Your pawn lands on d6 and the black pawn on d5 is removed. Miss your chance now and it is gone forever.'},
 {t:'Two rooks, one ladder',lesson:'Two rooks can force checkmate on their own: one cuts off a rank, the other delivers check. Walk the king to the edge.',
  fen:'6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1',ok:['b1b8'],hint:'The rook on a7 already controls the 7th rank. Where can the other give check?',why:'Rb8# works because the king cannot step to the 7th rank and the 8th is covered by the rook that checks.'},
 {t:'Mate, not stalemate',lesson:'When you are winning, make sure the opponent still has a legal move or is in check. If they have no moves and are not in check, the game is a draw.',
  fen:'7k/1Q6/5K2/8/8/8/8/8 w - - 0 1',ok:['b7g7'],hint:'One tempting queen move leaves black with no moves at all, and that is a draw. Find the move that attacks the king and is guarded by your king.',why:'Qg7# is checkmate: your king guards the queen. Qf7 or Kg6-style moves would be stalemate, a wasted win.'}
];
function chDrillCost(){return chNice(150*chScale())}
let chDrSel=-1;
const chDrState=()=>{const d=S.chess.drl;return d&&DR[d.id]?d:null};
function chDrOk(dr,g,m){
  if(dr.kind==='safe'){const n=chApply(g,m),q=n.b.indexOf('wQ');return q>=0&&!chAtt(n.b,q,'b')}
  return dr.ok.some(s=>m.f===chSqi(s.slice(0,2))&&m.t===chSqi(s.slice(2)));
}
function chDrBoard(g,sel,rings){
  const tg={};if(sel>=0)chLegal(g).filter(m=>m.f===sel).forEach(m=>{tg[m.t]=m.cap?'cap':'mv'});
  let h='<div id="drBoard" class="chboard" style="width:min(100%,420px)">';
  for(let s=0;s<64;s++){const p=g.b[s],r=s>>3,c=s&7;
    h+='<div class="chsq '+((r+c)%2?'d':'l')+(s===sel?' sel':'')+(tg[s]?' '+tg[s]:'')+(rings&&rings.includes(s)?' cap':'')+(g.last&&(g.last[0]===s||g.last[1]===s)?' last':'')+'" data-sq="'+s+'">'+(p?'<span class="'+(p[0]==='w'?'chw':'chb')+'">'+CHG[p[1]]+'</span>':'')+'</div>'}
  return h+'</div>';
}
function drRender(){
  const ch=S.chess,box=$('#chDr');if(!box)return;
  ch.dr=ch.dr||{};const d=chDrState(),cost=chDrillCost();
  if(chView==='drill'&&!d){chView='drills'}
  if(chView==='drills'){
    const done=Object.keys(ch.dr).length;
    box.innerHTML='<h3 style="margin:0 0 4px">Chess drills</h3><p style="margin:0 0 12px">Short puzzles that teach one idea each. Every drill costs <b>'+fmt(cost)+'</b> chips and the fee is never refunded, but you can retry the puzzle as often as you like once it is open. Completed: <b>'+done+' of '+DR.length+'</b>.</p><div class="drgrid">'+
      DR.map((x,i)=>{const ok=Math.floor(S.chips)>=cost;return'<button class="drcard'+(ch.dr[i]?' done':'')+'" data-dr="'+i+'"'+(ok?'':' disabled')+'><span class="drn">'+(ch.dr[i]?'&#10003;':(i+1))+'</span><b>'+x.t+'</b><span class="drp">'+(ok?fmt(cost)+' chips':'Need '+fmt(cost-Math.floor(S.chips))+' more')+'</span></button>'}).join('')+'</div>';
    return;
  }
  const dr=DR[d.id],g=d.show||d.solved?chFen(dr.fen):(d.g?d.g:chFen(dr.fen));
  let rings=null;
  if(d.show){const a=dr.ok||[];rings=a.length?[chSqi(a[0].slice(0,2)),chSqi(a[0].slice(2))]:null}
  let h='<div class="row sp" style="margin-bottom:6px"><h3 style="margin:0">Drill '+(d.id+1)+' of '+DR.length+' &middot; '+dr.t+'</h3></div><p style="margin:0 0 10px">'+dr.lesson+'</p>';
  const pos=d.solved&&d.g?d.g:(d.g||chFen(dr.fen));
  h+=chDrBoard(pos,chDrSel,d.show?rings:null);
  h+='<div class="msg" style="margin-top:10px">'+(d.solved?'<b>Correct!</b> '+dr.why:d.show?'<b>Answer:</b> '+(dr.ok?dr.ok[0].slice(0,2)+' to '+dr.ok[0].slice(2):'move your queen away from danger')+'. '+dr.why:d.fail?'<b>Not quite.</b> '+dr.hint:'You are White. Tap a piece, then its destination.')+'</div><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">';
  if(!d.solved){h+='<button class="btn sm" data-act="reset">Reset board</button>'+(d.show?'':'<button class="btn sm" data-act="show">Show answer</button>')}
  else{const nx=d.id+1<DR.length?d.id+1:-1;if(nx>=0)h+='<button class="btn primary" data-act="next"'+(Math.floor(S.chips)>=cost?'':' disabled')+'>Next drill &middot; '+fmt(cost)+' chips</button>'}
  h+='<button class="btn sm" data-act="list">All drills</button></div>';
  box.innerHTML=h;
}
function chDrBuy(i){
  const ch=S.chess,cost=chDrillCost();
  if(Math.floor(S.chips)<cost){toast('A drill costs '+fmt(cost)+' chips');return}
  spend(cost,'ch');ch.drl={id:i,tries:0,solved:0,g:null,fail:0,show:0};chView='drill';chDrSel=-1;touch();flush();chRender();
}
$('#chDr').addEventListener('click',e=>{
  const ch=S.chess,t=e.target;
  const dc=t.closest('[data-dr]');if(dc){chDrBuy(+dc.dataset.dr);return}
  const act=t.closest('[data-act]');
  if(act){
    const a=act.dataset.act,d=chDrState();
    if(a==='list'){chView='drills';chDrSel=-1;if(d&&d.solved)ch.drl=null;chRender();return}
    if(a==='next'&&d){chDrBuy(d.id+1);return}
    if(a==='reset'&&d){d.g=null;d.fail=0;chDrSel=-1;touch();flush();drRender();return}
    if(a==='show'&&d){d.show=1;d.g=null;chDrSel=-1;touch();flush();drRender();return}
    return;
  }
  const sq=t.closest('[data-sq]'),d=chDrState();if(!sq||!d||d.solved||d.show)return;
  const dr=DR[d.id],g=d.g||chFen(dr.fen),s=+sq.dataset.sq,p=g.b[s];
  if(chDrSel>=0){
    const m=chLegal(g).find(x=>x.f===chDrSel&&x.t===s);
    if(m){
      d.tries++;chDrSel=-1;
      if(chDrOk(dr,g,m)){d.solved=1;d.g=chApply(g,m);ch.dr=ch.dr||{};ch.dr[d.id]=1}
      else{d.fail=1;d.g=chFen(dr.fen)}
      touch();flush();drRender();return;
    }
  }
  chDrSel=(p&&p[0]==='w'&&s!==chDrSel)?s:-1;drRender();
});
