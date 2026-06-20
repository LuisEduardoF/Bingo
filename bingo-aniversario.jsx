import { useState, useCallback, useMemo, useEffect } from "react";

const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const colOf = n => n<=15?"B":n<=30?"I":n<=45?"N":n<=60?"G":"O";

const C = {
  cream:"#F5EFD7", olive:"#8B9A2B", oliveDim:"#5F6E1A",
  red:"#CC1122", dark:"#1A1A1A", gold:"#D4AF37", goldDark:"#9A7010",
  yellow:"#FFD93B",
};

// ╔══════════════════════════════════════════════════════════════════╗
// ║  👉 PNG NO CENTRO DAS ESTRELAS                                      ║
// ║  Cole abaixo a URL/caminho do PNG. Ele aparece centralizado em     ║
// ║  cada estrela do fundo, tingido na MESMA cor das estrelas.        ║
// ║  Deixe "" (vazio) para não mostrar imagem.                        ║
// ╚══════════════════════════════════════════════════════════════════╝
const STAR_PNG_SRC  = "";          // ex.: "/minha-imagem.png"
const STAR_COLOR    = "#74842A";   // cor (e contraste) das estrelas + do PNG
const STAR_PNG_TINT = true;        // true = pinta o PNG na cor das estrelas

// big background stars — drift slowly down the page, looping forever
const DRIFT_STARS = [
  {s:300,x:"9%",  op:.18, dur:34, delay:-5,  spin:40},
  {s:150,x:"82%", op:.16, dur:26, delay:-18, spin:-30},
  {s:220,x:"60%", op:.15, dur:40, delay:-31, spin:24},
  {s:100,x:"33%", op:.17, dur:22, delay:-12, spin:-45},
  {s:130,x:"91%", op:.14, dur:30, delay:-25, spin:35},
  {s:80, x:"47%", op:.16, dur:20, delay:-8,  spin:-22},
  {s:64, x:"72%", op:.15, dur:24, delay:-20, spin:50},
  {s:175,x:"21%", op:.15, dur:37, delay:-28, spin:-16},
];

// comets — yellow trail ending in a star-shaped head
const SHOOT = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  x:  4 + (i * 6.7 + 11) % 84,
  y:  (i * 13.1 + 3) % 70,
  angle: 28 + (i * 7.3 + 5) % 30,
  len: 70 + (i * 11 + 7) % 110,
  w:   2.4 + (i * 0.4 + 0.3) % 2.0,
  head: 13 + (i * 1.7) % 9,
  delay: (i * 1.37 + 0.5) % 11,
  dur:  5.5 + (i * 0.73 + 1) % 5,
}));

const COLS     = [{lo:1,hi:15},{lo:16,hi:30},{lo:31,hi:45},{lo:46,hi:60},{lo:61,hi:75}];
const COL_LTRS = ["B","I","N","G","O"];

// ── prizes: each row + each column + full card ──────────────────────────────────
const ROW_PRIZES = [0,1,2,3,4].map(r => ({
  id:`row${r+1}`, title:`Linha ${r+1}`, detail:`Complete a ${r+1}ª linha`,
  kind:"row", idx:r, activeColor:C.olive,
  bg:"#EEF3E0", border:C.olive, textColor:C.oliveDim, badge:null,
}));

const COL_PRIZES = [0,1,2,3,4].map(c => {
  if (c===0) return { id:"colB", title:"Coluna B", detail:"Presente especial da Bonella",
    kind:"col", idx:0, activeColor:C.red, bg:"#FEF0F0", border:C.red, textColor:C.red,
    badge:{label:"🎁 Bonella", bg:C.red, text:"#fff"} };
  if (c===1) return { id:"colI", title:"Coluna I", detail:"Presente especial da Isa",
    kind:"col", idx:1, activeColor:C.goldDark, bg:"#FFFAE8", border:C.gold, textColor:"#7A6010",
    badge:{label:"🎁 Isa", bg:C.gold, text:"#5A4008"} };
  const L = COL_LTRS[c];
  return { id:`col${L}`, title:`Coluna ${L}`, detail:`Complete a coluna ${L}`,
    kind:"col", idx:c, activeColor:C.olive, bg:"#EEF3E0", border:C.olive,
    textColor:C.oliveDim, badge:null };
});

const FULL_PRIZE = { id:"cartela", title:"Cartela Fechada", detail:"Complete os 25 números",
  kind:"full", idx:null, activeColor:C.gold, bg:C.dark, border:C.gold, textColor:C.gold,
  badge:{label:"🏆 Prêmio Maior", bg:C.gold, text:C.dark} };

const PRIZES = [...ROW_PRIZES, ...COL_PRIZES, FULL_PRIZE];

const PRIZE_GROUPS = [
  { label:"Linhas",  items:ROW_PRIZES },
  { label:"Colunas", items:COL_PRIZES },
  { label:"Cartela", items:[FULL_PRIZE] },
];

const pillLabel = p => p.kind==="row" ? `${p.idx+1}` : p.kind==="col" ? COL_LTRS[p.idx] : "🏆";

// ── quiz de desempate: perguntas padrão (edite pelo botão ⚙) ────────────────────
const DEFAULT_QUESTIONS = [
  { id:"q1", q:"Em que mês é o aniversário da Isa e da Bonella?",
    options:["Junho","Janeiro","Setembro","Dezembro"], correct:0 },
  { id:"q2", q:"Quantos números tem uma cartela de bingo (5×5)?",
    options:["20","24","25","30"], correct:2 },
  { id:"q3", q:"Qual letra do BINGO cobre os números de 31 a 45?",
    options:["B","I","N","G"], correct:2 },
];

// answer tiles: color + shape (esquerda = tecla 1, direita = tecla 9)
const OPT_STYLE = [
  { bg:"#E21B3C", shape:"▲" },
  { bg:"#1368CE", shape:"◆" },
  { bg:"#D89E00", shape:"●" },
  { bg:"#26890C", shape:"■" },
];
const QUIZ_TARGET = 1; // quem acertar primeiro (1 vez) vence o desempate

// burst particles for the draw-explosion
const BURST_COLORS = [C.gold, C.yellow, C.red, C.olive];
const makeParticles = () =>
  Array.from({ length: 26 }, () => {
    const ang  = Math.random() * Math.PI * 2;
    const dist = 42 + Math.random() * 95;
    return {
      tx: Math.cos(ang) * dist,
      ty: Math.sin(ang) * dist,
      rot: (Math.random()*2-1) * 380,
      size: 9 + Math.random() * 14,
      color: BURST_COLORS[Math.floor(Math.random()*BURST_COLORS.length)],
      dur: 0.75 + Math.random() * 0.55,
      delay: Math.random() * 0.07,
    };
  });

// ── star svg ───────────────────────────────────────────────────────────────────
function StarSvg({ size, color, opacity=1, rotate=0 }) {
  const pts = Array.from({length:10},(_,i)=>{
    const a=(Math.PI*i)/5-Math.PI/2, r=i%2===0?size/2:size/4.6;
    return `${size/2+r*Math.cos(a)},${size/2+r*Math.sin(a)}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true"
      style={{opacity,transform:`rotate(${rotate}deg)`,display:"block",flexShrink:0}}>
      <polygon points={pts} fill={color}/>
    </svg>
  );
}

// small solid star for comet heads
function HeadStar({ size, color }) {
  const pts = Array.from({length:10},(_,i)=>{
    const a=(Math.PI*i)/5-Math.PI/2, r=i%2===0?size/2:size/5;
    return `${size/2+r*Math.cos(a)},${size/2+r*Math.sin(a)}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true"
      style={{display:"block",filter:`drop-shadow(0 0 ${size*0.4}px ${color})`}}>
      <polygon points={pts} fill={color}/>
    </svg>
  );
}

// ── mini board (row / col / full) ───────────────────────────────────────────────
function MiniBoard({ kind, idx, activeColor, cs=5 }) {
  const active = (r,c) =>
    kind==="row" ? r===idx :
    kind==="col" ? c===idx :
    kind==="full" ? true : false;
  return (
    <div>
      {kind==="col" && (
        <div style={{display:"grid",gridTemplateColumns:`repeat(5,${cs}px)`,gap:2,marginBottom:2}}>
          {COL_LTRS.map((l,i)=>(
            <div key={l} style={{fontSize:5,fontFamily:"'Nunito',sans-serif",fontWeight:900,
              textAlign:"center",color:i===idx?activeColor:"#DDD"}}>{l}</div>
          ))}
        </div>
      )}
      <div style={{display:"grid",gridTemplateColumns:`repeat(5,${cs}px)`,gap:2}}>
        {Array.from({length:25},(_,k)=>{
          const r=Math.floor(k/5),c=k%5;
          return <div key={k} style={{width:cs,height:cs,borderRadius:2,
            background:active(r,c)?activeColor:"#E8E4D6"}}/>;
        })}
      </div>
    </div>
  );
}

// ── coin display ───────────────────────────────────────────────────────────────
function CoinDisplay({ phase, result }) {
  const animName   = result==="coroa"?"coinFlipCoroa":"coinFlipCara";
  const finalAngle = result==="coroa"?"rotateY(180deg)":"rotateY(0deg)";
  const style = phase==="flipping"
    ? { animation:`${animName} 3.3s cubic-bezier(.15,.85,.35,1) forwards` }
    : { transform: phase==="result" ? finalAngle : "rotateY(0deg)", transition:"none" };
  return (
    <div style={{perspective:700,width:110,height:110,margin:"0 auto"}}>
      <div style={{width:110,height:110,position:"relative",transformStyle:"preserve-3d",...style}}>
        <div style={{position:"absolute",inset:0,borderRadius:"50%",backfaceVisibility:"hidden",
          background:"radial-gradient(circle at 38% 32%, #F5CC40, #C07808)",
          display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
          boxShadow:"inset 0 -4px 8px rgba(0,0,0,.3)"}}>
          <div style={{fontSize:30,lineHeight:1}}>⭐</div>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:13,color:"#5A3E00",marginTop:2}}>CARA</div>
        </div>
        <div style={{position:"absolute",inset:0,borderRadius:"50%",backfaceVisibility:"hidden",
          transform:"rotateY(180deg)",
          background:"radial-gradient(circle at 38% 32%, #D4B850, #9A6808)",
          display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
          boxShadow:"inset 0 -4px 8px rgba(0,0,0,.3)"}}>
          <div style={{fontSize:28,lineHeight:1}}>👑</div>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:13,color:"#5A3E00",marginTop:2}}>COROA</div>
        </div>
      </div>
    </div>
  );
}

// ── tiebreaker modal: menu → coin OR quiz ───────────────────────────────────────
function TieModal({ tie, prizeTitle, questions, on }) {
  const [a, b] = tie.players;
  const decided = tie.coinWinner || tie.quizWinner;
  const [dragP, setDragP] = useState(null);

  const shell = (children) => (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.78)",
      display:"flex",alignItems:"center",justifyContent:"center",zIndex:500,padding:20}}>
      <div style={{background:C.cream,borderRadius:28,padding:"26px 24px",maxWidth:430,width:"100%",
        textAlign:"center",position:"relative",boxShadow:"0 20px 60px rgba(0,0,0,.4)",
        border:`3px solid ${C.gold}`,maxHeight:"90vh",overflowY:"auto"}}>
        {!decided && tie.coinPhase!=="flipping" && (
          <button onClick={on.close} aria-label="Fechar" style={{position:"absolute",top:14,right:16,
            background:"none",border:"none",cursor:"pointer",fontSize:18,color:"#AAA",lineHeight:1}}>✕</button>
        )}
        {children}
      </div>
    </div>
  );

  // ── MENU ──
  if (tie.mode === "menu") {
    const noQ = questions.length === 0;
    return shell(<>
      <div style={{fontSize:30,marginBottom:6}}>⚖️</div>
      <div style={{fontFamily:"'Fredoka One',cursive",fontSize:21,color:C.dark,marginBottom:3}}>
        Empate!
      </div>
      <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:12,color:"#999",marginBottom:20}}>
        {a} e {b} empataram em "{prizeTitle}". Como decidir?
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:11}}>
        <button onClick={()=>on.pickMode("coin")} style={{padding:"16px",
          fontFamily:"'Fredoka One',cursive",fontSize:18,background:C.gold,color:"#5A3E00",
          border:"none",borderRadius:14,cursor:"pointer",boxShadow:"0 4px 14px rgba(212,175,55,.4)"}}>
          🪙 Cara ou Coroa
        </button>
        <button onClick={()=>!noQ && on.pickMode("quiz")} disabled={noQ} style={{padding:"16px",
          fontFamily:"'Fredoka One',cursive",fontSize:18,
          background:noQ?"#DDD":C.red,color:noQ?"#999":"#fff",
          border:"none",borderRadius:14,cursor:noQ?"default":"pointer",
          boxShadow:noQ?"none":"0 4px 14px rgba(204,17,34,.35)"}}>
          ❓ Quiz (quem responde primeiro)
        </button>
        {noQ && (
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:11,color:"#BBB"}}>
            Adicione perguntas no botão ⚙ para liberar o quiz.
          </div>
        )}
      </div>
    </>);
  }

  // ── COIN ──
  if (tie.mode === "coin") {
    const { coinPhase, coinPick, coinAssign, coinResult, coinWinner } = tie;
    return shell(<>
      <div style={{fontSize:26,marginBottom:4}}>🪙</div>
      <div style={{fontFamily:"'Fredoka One',cursive",fontSize:19,color:C.dark,marginBottom:2}}>
        Cara ou Coroa!
      </div>
      <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:11,color:"#999",marginBottom:16}}>
        {prizeTitle}
      </div>
      <div style={{marginBottom:18}}><CoinDisplay phase={coinPhase} result={coinResult}/></div>

      {coinPhase==="choosing" && !coinPick && (
        <>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:14,color:C.dark,marginBottom:4}}>
            <strong>{a}</strong>, escolha seu lado:
          </div>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:11,color:"#999",marginBottom:12}}>
            {b} fica automaticamente com o outro lado.
          </div>
          <div style={{display:"flex",gap:10}}>
            <button onClick={()=>on.coinPick("cara")} style={{flex:1,padding:"13px 0",
              fontFamily:"'Fredoka One',cursive",fontSize:16,background:C.gold,color:"#5A3E00",
              border:"none",borderRadius:11,cursor:"pointer"}}>⭐ CARA</button>
            <button onClick={()=>on.coinPick("coroa")} style={{flex:1,padding:"13px 0",
              fontFamily:"'Fredoka One',cursive",fontSize:16,background:"#8B6914",color:"#fff",
              border:"none",borderRadius:11,cursor:"pointer"}}>👑 COROA</button>
          </div>
        </>
      )}

      {coinPhase==="choosing" && coinPick && (
        <>
          <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:16,flexWrap:"wrap"}}>
            <span style={{background:"#fff",border:"2px solid #E0E0D8",borderRadius:20,
              padding:"6px 14px",fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:13,color:C.dark}}>
              {a}: {coinAssign[a].toUpperCase()}
            </span>
            <span style={{background:"#fff",border:"2px solid #E0E0D8",borderRadius:20,
              padding:"6px 14px",fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:13,color:C.dark}}>
              {b}: {coinAssign[b].toUpperCase()}
            </span>
          </div>
          <button onClick={on.coinFlip} style={{width:"100%",padding:"15px",
            fontFamily:"'Fredoka One',cursive",fontSize:19,background:C.red,color:"#fff",
            border:"none",borderRadius:14,cursor:"pointer",boxShadow:"0 4px 16px rgba(204,17,34,.4)"}}>
            🎲 Lançar a Moeda!
          </button>
        </>
      )}

      {coinPhase==="flipping" && (
        <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:13,color:C.olive,
          marginTop:4,animation:"floatText 0.8s ease-in-out infinite"}}>A moeda está no ar… ✨</div>
      )}

      {coinPhase==="result" && (
        <>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:24,color:C.olive,marginBottom:4}}>
            {coinResult?.toUpperCase()}!
          </div>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:24,color:C.red,marginBottom:18,
            animation:"resultBounce .5s ease-out"}}>🎉 {coinWinner} ganhou!</div>
          <button onClick={on.close} style={{padding:"12px 28px",fontFamily:"'Fredoka One',cursive",
            fontSize:16,background:C.olive,color:"#fff",border:"none",borderRadius:12,cursor:"pointer"}}>
            Confirmar e Fechar
          </button>
        </>
      )}

      {coinPhase!=="result" && coinPhase!=="flipping" && (
        <button onClick={()=>on.backToMenu()} style={{marginTop:14,background:"none",border:"none",
          cursor:"pointer",fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:11,
          color:"#BBB",textDecoration:"underline"}}>‹ trocar tipo de desempate</button>
      )}
    </>);
  }

  // ── QUIZ (quem aperta primeiro: esquerda=1, direita=9) ──
  if (tie.mode === "quiz") {
    const { current, scores, quizPhase, quizWinner, answering, timeLeft, wrongPicks=[] } = tie;
    const answeringName = answering!=null ? tie.players[answering] : null;
    const answeringSide = answering===0 ? "Esquerda (1)" : answering===1 ? "Direita (9)" : "";
    const showCorrect = quizPhase==="reveal";
    const clickable = quizPhase==="answer" || quizPhase==="second";

    const renderOptions = () => (
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:13}}>
        {current.options.map((opt,oi)=>{
          if(opt==null||opt==="") return null;
          const isCorrect = oi===current.correct;
          const isWrong   = wrongPicks.includes(oi);
          const dim = (showCorrect && !isCorrect) || isWrong;
          const st = OPT_STYLE[oi];
          const Tile = clickable ? "button" : "div";
          return (
            <Tile key={oi}
              onClick={clickable ? ()=>on.quizPick(oi) : undefined}
              disabled={clickable && isWrong}
              style={{background:st.bg,borderRadius:10,padding:"11px 10px",
                display:"flex",alignItems:"center",gap:7,textAlign:"left",width:"100%",
                border:"none",font:"inherit",
                opacity:dim?0.32:1,
                cursor:clickable && !isWrong ? "pointer" : "default",
                outline:showCorrect&&isCorrect?"3px solid #fff":"none",
                outlineOffset:showCorrect&&isCorrect?"-3px":0,
                transition:"opacity .25s"}}>
              <span style={{fontSize:16,color:"#fff",lineHeight:1}}>{st.shape}</span>
              <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:13,
                color:"#fff",lineHeight:1.2}}>{opt}</span>
              {showCorrect&&isCorrect && <span style={{marginLeft:"auto",fontSize:15}}>✓</span>}
              {isWrong && <span style={{marginLeft:"auto",fontSize:15}}>✗</span>}
            </Tile>
          );
        })}
      </div>
    );

    return shell(<>
      <div style={{fontFamily:"'Fredoka One',cursive",fontSize:18,color:C.dark,marginBottom:2}}>
        ❓ Quiz · Desempate
      </div>
      <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:11,color:"#999",marginBottom:12}}>
        {prizeTitle} · quem acertar primeiro vence
      </div>

      {/* SIDES — arraste cada pessoa para o seu lado */}
      {quizPhase==="sides" && (
        <>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:13,
            color:C.dark,marginBottom:4}}>Defina os lados</div>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:11,
            color:"#999",marginBottom:14}}>
            Arraste cada pessoa para o lado dela (ou toque em ⇄ para trocar).
          </div>
          <div style={{display:"flex",gap:10,marginBottom:14}}>
            {[["left","Esquerda","1",a],["right","Direita","9",b]].map(([side,label,key,player])=>(
              <div key={side}
                onDragOver={e=>e.preventDefault()}
                onDrop={()=>{ if(dragP) on.assignSide(dragP, side); setDragP(null); }}
                style={{flex:1,background:dragP&&dragP!==player?"#F3F6E8":"#EEF0E2",
                  border:`2px dashed ${dragP&&dragP!==player?C.olive:"#CFD3B8"}`,
                  borderRadius:14,padding:"12px 8px",textAlign:"center",
                  transition:"all .15s"}}>
                <div style={{fontFamily:"'Fredoka One',cursive",fontSize:30,color:C.oliveDim,lineHeight:1}}>{key}</div>
                <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:10,
                  color:"#999",letterSpacing:"1px",textTransform:"uppercase",marginBottom:8}}>{label}</div>
                <div draggable
                  onDragStart={()=>setDragP(player)}
                  onDragEnd={()=>setDragP(null)}
                  style={{background:C.olive,color:"#fff",borderRadius:10,padding:"10px 8px",
                    fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:13,cursor:"grab",
                    opacity:dragP===player?0.4:1,
                    display:"flex",alignItems:"center",justifyContent:"center",gap:5,
                    whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",
                    boxShadow:"0 2px 6px rgba(0,0,0,.15)",userSelect:"none"}}>
                  <span aria-hidden="true">⠿</span>{player}
                </div>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>on.assignSide(b,"left")} style={{flex:"0 0 auto",padding:"11px 16px",
              fontFamily:"'Fredoka One',cursive",fontSize:14,background:"#fff",color:C.dark,
              border:`2px solid ${C.dark}`,borderRadius:11,cursor:"pointer"}}>⇄ Trocar</button>
            <button onClick={on.startBuzz} style={{flex:1,padding:"13px",
              fontFamily:"'Fredoka One',cursive",fontSize:16,background:C.red,color:"#fff",
              border:"none",borderRadius:12,cursor:"pointer",
              boxShadow:"0 4px 14px rgba(204,17,34,.35)"}}>▶ Começar</button>
          </div>
          <button onClick={()=>on.backToMenu()} style={{marginTop:14,background:"none",border:"none",
            cursor:"pointer",fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:11,
            color:"#BBB",textDecoration:"underline"}}>‹ trocar tipo de desempate</button>
        </>
      )}

      {/* scoreboard with side labels */}
      {quizPhase!=="sides" && (
        <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:14}}>
          {[a,b].map((p,pi)=>(
            <div key={p} style={{flex:1,borderRadius:12,padding:"8px 6px",
              background: answering===pi ? C.olive : "#fff",
              border:`2px solid ${answering===pi ? C.oliveDim : "#E0E0D8"}`}}>
              <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:9,
                letterSpacing:"1px",textTransform:"uppercase",
                color: answering===pi ? "rgba(255,255,255,.8)" : "#BBB"}}>
                {pi===0?"Esquerda · 1":"Direita · 9"}
              </div>
              <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:13,
                color: answering===pi ? "#fff" : C.dark,
                whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p}</div>
            </div>
          ))}
        </div>
      )}

      {/* question card */}
      {current && quizPhase!=="sides" && quizPhase!=="tie" && quizPhase!=="done" && (
        <div style={{background:C.dark,borderRadius:14,padding:"14px 14px",marginBottom:12}}>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:15,color:"#fff",lineHeight:1.35}}>
            {current.q}
          </div>
        </div>
      )}

      {/* BUZZ — esperando alguém apertar */}
      {quizPhase==="buzz" && (
        <>
          {renderOptions()}
          <div style={{display:"flex",gap:8,marginBottom:12}}>
            <div style={{flex:1,background:"#EEF0E2",borderRadius:10,padding:"11px 8px",textAlign:"center"}}>
              <div style={{fontFamily:"'Fredoka One',cursive",fontSize:26,color:C.oliveDim}}>1</div>
              <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:11,color:C.dark}}>{a}</div>
              <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:9,color:"#999"}}>Esquerda</div>
            </div>
            <div style={{flex:1,background:"#EEF0E2",borderRadius:10,padding:"11px 8px",textAlign:"center"}}>
              <div style={{fontFamily:"'Fredoka One',cursive",fontSize:26,color:C.oliveDim}}>9</div>
              <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:11,color:C.dark}}>{b}</div>
              <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:9,color:"#999"}}>Direita</div>
            </div>
          </div>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:15,color:C.red,
            animation:"floatText 0.9s ease-in-out infinite"}}>
            Quem souber, aperte sua tecla! ⚡
          </div>
          <button onClick={()=>on.backToMenu()} style={{marginTop:14,background:"none",border:"none",
            cursor:"pointer",fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:11,
            color:"#BBB",textDecoration:"underline"}}>‹ trocar tipo de desempate</button>
        </>
      )}

      {/* ANSWER / SECOND — countdown + responder */}
      {(quizPhase==="answer" || quizPhase==="second") && (
        <>
          <div style={{marginBottom:10}}>
            <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:13,color:C.dark,marginBottom:6}}>
              {quizPhase==="second" ? "Vez do 2º — " : "Vez de "}
              <strong>{answeringName}</strong> <span style={{color:"#999",fontWeight:700,fontSize:11}}>({answeringSide})</span>
            </div>
            {/* timer bar */}
            <div style={{height:10,background:"#E8E4D6",borderRadius:6,overflow:"hidden"}}>
              <div style={{height:"100%",width:`${(timeLeft/5)*100}%`,
                background: timeLeft<=2 ? C.red : C.olive,
                borderRadius:6,transition:"width 1s linear"}}/>
            </div>
            <div style={{fontFamily:"'Fredoka One',cursive",fontSize:22,
              color: timeLeft<=2 ? C.red : C.oliveDim,marginTop:4}}>{timeLeft}s</div>
          </div>
          {renderOptions()}
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:11,color:"#999"}}>
            Clique na resposta escolhida.
          </div>
        </>
      )}

      {/* REVEAL — resultado da pergunta */}
      {quizPhase==="reveal" && (() => {
        const reached = scores[a]>=QUIZ_TARGET || scores[b]>=QUIZ_TARGET;
        return (
          <>
            {renderOptions()}
            <div style={{fontFamily:"'Fredoka One',cursive",fontSize:18,
              color: tie.resultPlayer ? C.olive : "#999",marginBottom:14}}>
              {tie.resultPlayer ? `🎉 ${tie.resultPlayer} acertou!` : "Ninguém acertou 😬"}
            </div>
            <button onClick={on.quizNext} style={{width:"100%",padding:"13px",
              fontFamily:"'Fredoka One',cursive",fontSize:16,background:C.red,color:"#fff",
              border:"none",borderRadius:12,cursor:"pointer"}}>
              {reached ? "Ver Resultado →" : "Próxima Pergunta →"}
            </button>
          </>
        );
      })()}

      {/* TIE — ainda empatados */}
      {quizPhase==="tie" && (
        <>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:18,color:C.dark,marginBottom:14}}>
            Ainda empatados! 😅
          </div>
          <button onClick={()=>on.pickMode("coin")} style={{width:"100%",padding:"14px",
            fontFamily:"'Fredoka One',cursive",fontSize:17,background:C.gold,color:"#5A3E00",
            border:"none",borderRadius:13,cursor:"pointer"}}>
            🪙 Decidir no Cara ou Coroa
          </button>
        </>
      )}

      {/* DONE */}
      {quizPhase==="done" && (
        <>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:25,color:C.red,marginBottom:18,
            animation:"resultBounce .5s ease-out"}}>🎉 {quizWinner} ganhou!</div>
          <button onClick={on.close} style={{padding:"12px 28px",fontFamily:"'Fredoka One',cursive",
            fontSize:16,background:C.olive,color:"#fff",border:"none",borderRadius:12,cursor:"pointer"}}>
            Confirmar e Fechar
          </button>
        </>
      )}
    </>);
  }

  return null;
}

// ── question manager modal ──────────────────────────────────────────────────────
function QuestionManager({ questions, onAdd, onRemove, onClose }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState(["","","",""]);
  const [correct, setCorrect] = useState(0);
  const filled = opts.filter(o=>o.trim()).length;
  const canAdd = q.trim() && filled>=2 && opts[correct]?.trim();

  const add = () => {
    if(!canAdd) return;
    onAdd({ id:`q${Date.now()}`, q:q.trim(),
      options:opts.map(o=>o.trim()), correct });
    setQ(""); setOpts(["","","",""]); setCorrect(0);
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.78)",
      display:"flex",alignItems:"center",justifyContent:"center",zIndex:600,padding:20}}>
      <div style={{background:C.cream,borderRadius:24,padding:"22px 22px",maxWidth:460,width:"100%",
        position:"relative",boxShadow:"0 20px 60px rgba(0,0,0,.4)",border:`3px solid ${C.olive}`,
        maxHeight:"90vh",overflowY:"auto"}}>
        <button onClick={onClose} aria-label="Fechar" style={{position:"absolute",top:14,right:16,
          background:"none",border:"none",cursor:"pointer",fontSize:18,color:"#AAA",lineHeight:1}}>✕</button>
        <div style={{fontFamily:"'Fredoka One',cursive",fontSize:19,color:C.dark,marginBottom:3}}>
          ⚙ Perguntas do Quiz
        </div>
        <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:11,color:"#999",marginBottom:16}}>
          Usadas no desempate por quiz de velocidade.
        </div>

        {/* existing */}
        {questions.length>0 ? (
          <div style={{display:"flex",flexDirection:"column",gap:7,marginBottom:18}}>
            {questions.map((item,i)=>(
              <div key={item.id} style={{background:"#fff",borderRadius:10,padding:"9px 11px",
                border:"2px solid #E8E4D6",display:"flex",gap:8,alignItems:"flex-start"}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:12,
                    color:C.dark,lineHeight:1.3}}>{i+1}. {item.q}</div>
                  <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:11,
                    color:C.olive,marginTop:2}}>✓ {item.options[item.correct]}</div>
                </div>
                <button onClick={()=>onRemove(item.id)} aria-label="Remover"
                  style={{background:"none",border:"none",cursor:"pointer",color:C.red,
                  fontSize:14,padding:0,lineHeight:1,flexShrink:0}}>🗑</button>
              </div>
            ))}
          </div>
        ) : (
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:12,color:"#BBB",
            textAlign:"center",margin:"10px 0 18px"}}>Nenhuma pergunta ainda.</div>
        )}

        {/* add form */}
        <div style={{background:"#fff",borderRadius:12,padding:"13px 13px",border:`2px solid ${C.olive}`}}>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:13,color:C.oliveDim,marginBottom:9}}>
            Nova pergunta
          </div>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Texto da pergunta…"
            style={{width:"100%",padding:"8px 10px",marginBottom:9,fontFamily:"'Nunito',sans-serif",
              fontSize:13,border:"1.5px solid #DDD",borderRadius:8,outline:"none",color:C.dark}}/>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:10,color:"#999",
            marginBottom:6}}>Opções (marque a correta · mín. 2):</div>
          {opts.map((o,oi)=>(
            <div key={oi} style={{display:"flex",alignItems:"center",gap:7,marginBottom:6}}>
              <input type="radio" name="correct" checked={correct===oi}
                onChange={()=>setCorrect(oi)} aria-label={`Correta opção ${oi+1}`}
                style={{accentColor:OPT_STYLE[oi].bg,width:16,height:16,flexShrink:0,cursor:"pointer"}}/>
              <span style={{color:OPT_STYLE[oi].bg,fontSize:13,flexShrink:0}}>{OPT_STYLE[oi].shape}</span>
              <input value={o} onChange={e=>setOpts(p=>p.map((x,k)=>k===oi?e.target.value:x))}
                placeholder={`Opção ${oi+1}`}
                style={{flex:1,minWidth:0,padding:"6px 9px",fontFamily:"'Nunito',sans-serif",fontSize:12,
                  border:"1.5px solid #DDD",borderRadius:7,outline:"none",color:C.dark}}/>
            </div>
          ))}
          <button onClick={add} disabled={!canAdd} style={{width:"100%",marginTop:6,padding:"10px",
            fontFamily:"'Fredoka One',cursive",fontSize:14,
            background:canAdd?C.olive:"#CCC",color:"#fff",border:"none",borderRadius:9,
            cursor:canAdd?"pointer":"default"}}>+ Adicionar Pergunta</button>
        </div>

        <button onClick={onClose} style={{width:"100%",marginTop:14,padding:"11px",
          fontFamily:"'Fredoka One',cursive",fontSize:15,background:C.dark,color:"#fff",
          border:"none",borderRadius:11,cursor:"pointer"}}>Fechar</button>
      </div>
    </div>
  );
}
// ── prize card ─────────────────────────────────────────────────────────────────
function PrizeCard({ prize:p, winners, inputVal, onInput, onAdd, onRemove, onCoin, cs=5 }) {
  return (
    <div style={{background:p.bg,border:`2px solid ${p.border}`,borderRadius:12,padding:"10px 10px"}}>
      <div style={{display:"flex",alignItems:"flex-start",gap:8,marginBottom:8}}>
        <div style={{flexShrink:0,marginTop:2}}>
          <MiniBoard kind={p.kind} idx={p.idx} activeColor={p.activeColor} cs={cs}/>
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:13,color:p.textColor,lineHeight:1.15}}>
            {p.title}
          </div>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:10,
            color:p.textColor,opacity:.75,lineHeight:1.3}}>
            {p.detail}
          </div>
          {p.badge && (
            <div style={{display:"inline-block",marginTop:3,background:p.badge.bg,color:p.badge.text,
              fontFamily:"'Fredoka One',cursive",fontSize:10,padding:"2px 7px",borderRadius:20}}>
              {p.badge.label}
            </div>
          )}
        </div>
      </div>
      {winners.length>0 && (
        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:7}}>
          {winners.map(w=>(
            <span key={w} style={{display:"inline-flex",alignItems:"center",gap:3,
              background:p.activeColor,color:"#fff",fontFamily:"'Nunito',sans-serif",
              fontWeight:800,fontSize:11,padding:"2px 7px",borderRadius:20}}>
              {w}
              <button onClick={()=>onRemove(w)} style={{background:"none",border:"none",cursor:"pointer",
                color:"rgba(255,255,255,.75)",fontSize:11,padding:0,lineHeight:1,fontFamily:"inherit"}}>✕</button>
            </span>
          ))}
        </div>
      )}
      <div style={{display:"flex",gap:5}}>
        <input value={inputVal} onChange={e=>onInput(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&inputVal.trim()&&onAdd()}
          placeholder="Ganhador…"
          style={{flex:1,minWidth:0,padding:"5px 8px",fontFamily:"'Nunito',sans-serif",fontSize:12,
            border:`1.5px solid ${p.border}`,borderRadius:7,
            background:"rgba(255,255,255,.85)",outline:"none",color:C.dark}}/>
        <button onClick={onAdd} disabled={!inputVal.trim()}
          style={{padding:"5px 9px",fontFamily:"'Fredoka One',cursive",fontSize:13,
            background:inputVal.trim()?p.activeColor:"#CCC",color:"#fff",border:"none",borderRadius:7,
            cursor:inputVal.trim()?"pointer":"default"}}>✓</button>
      </div>
      {winners.length>=2 && (
        <button onClick={onCoin} style={{width:"100%",marginTop:7,padding:"7px",
          fontFamily:"'Fredoka One',cursive",fontSize:12,
          background:C.gold,color:"#5A3E00",border:"none",borderRadius:7,
          cursor:"pointer",boxShadow:"0 2px 8px rgba(212,175,55,.35)"}}>
          ⚖️ Desempatar ({winners.length} empatados)
        </button>
      )}
    </div>
  );
}

// ── main ───────────────────────────────────────────────────────────────────────
export default function BingoCaller() {
  const [called,  setCalled]  = useState([]);
  const [bag,     setBag]     = useState(()=>shuffle(range(1,75)));
  const [dispNum, setDispNum] = useState(null);
  const [drawing, setDrawing] = useState(false);
  const [bursts,  setBursts]  = useState([]);
  const [pWin,    setPWin]    = useState(()=>Object.fromEntries(PRIZES.map(p=>[p.id,[]])));
  const [pInp,    setPInp]    = useState(()=>Object.fromEntries(PRIZES.map(p=>[p.id,""])));
  const [tie,     setTie]     = useState(null);
  const [quizQuestions, setQuizQuestions] = useState(DEFAULT_QUESTIONS);
  const [showQuestions, setShowQuestions] = useState(false);
  const [selGroupIdx, setSelGroupIdx] = useState(0);
  const [selPrizeId,  setSelPrizeId]  = useState(ROW_PRIZES[0].id);

  const pickGroup = gi => { setSelGroupIdx(gi); setSelPrizeId(PRIZE_GROUPS[gi].items[0].id); };
  const selGroup  = PRIZE_GROUPS[selGroupIdx];
  const selPrize  = PRIZES.find(p=>p.id===selPrizeId) ?? PRIZES[0];

  const calledSet  = useMemo(()=>new Set(called),[called]);
  const currentNum = called[0]??null;
  const gameOver   = bag.length===0;

  const draw = useCallback(()=>{
    if(drawing||gameOver) return;
    setDrawing(true);
    let tick=0;
    const iv=setInterval(()=>{
      setDispNum(Math.floor(Math.random()*75)+1);
      if(++tick>13){
        clearInterval(iv);
        const num=bag[0];
        setDispNum(num);
        setCalled(p=>[num,...p]);
        setBag(p=>p.slice(1));
        setDrawing(false);
        const bid=Date.now();
        setBursts(b=>[...b,{id:bid,parts:makeParticles()}]);
        setTimeout(()=>setBursts(b=>b.filter(x=>x.id!==bid)),1400);
      }
    },58);
  },[drawing,gameOver,bag]);

  const reset = ()=>{
    setCalled([]); setBag(shuffle(range(1,75)));
    setDispNum(null); setDrawing(false); setBursts([]);
    setPWin(Object.fromEntries(PRIZES.map(p=>[p.id,[]])));
    setPInp(Object.fromEntries(PRIZES.map(p=>[p.id,""])));
    setTie(null); setShowQuestions(false);
  };

  const addW   = id => { const n=pInp[id]?.trim(); if(!n) return;
    setPWin(p=>({...p,[id]:p[id].includes(n)?p[id]:[...p[id],n]}));
    setPInp(p=>({...p,[id]:""})); };
  const remW   = (id,n) => setPWin(p=>({...p,[id]:p[id].filter(w=>w!==n)}));
  // ── tiebreaker (menu → coin / quiz) ──
  const startTie = id => setTie({ prizeId:id, players:pWin[id].slice(0,2), mode:"menu" });
  const backToMenu = () => setTie(t => t ? { prizeId:t.prizeId, players:t.players, mode:"menu" } : null);

  const pickMode = mode => {
    if (mode==="coin") {
      setTie(t=>({ ...t, mode:"coin", coinPhase:"choosing",
        coinPick:null, coinAssign:null, coinResult:null, coinWinner:null }));
    } else if (mode==="quiz") {
      if (quizQuestions.length===0) return;
      const pool = shuffle(quizQuestions);
      setTie(t=>({ ...t, mode:"quiz", pool, qIdx:0, current:pool[0],
        scores:{ [t.players[0]]:0, [t.players[1]]:0 }, quizWinner:null,
        quizPhase:"sides", answering:null, buzzFirst:null, timeLeft:5,
        wrongPicks:[], resultPlayer:null }));
    }
  };

  // arrastar/atribuir um jogador a um lado (left = tecla 1, right = tecla 9)
  const assignSide = (player, side) => setTie(t=>{
    if (!t) return t;
    const other = t.players.find(p=>p!==player);
    const players = side==="left" ? [player, other] : [other, player];
    return { ...t, players };
  });
  const startBuzz = () => setTie(t=>({ ...t, quizPhase:"buzz",
    answering:null, buzzFirst:null, timeLeft:5, wrongPicks:[], resultPlayer:null }));

  const coinPick = side => setTie(t=>{
    const [a,b]=t.players;
    return { ...t, coinPick:side,
      coinAssign:{ [a]:side, [b]:side==="cara"?"coroa":"cara" } };
  });
  const coinFlip = () => {
    setTie(t=>{
      const result=Math.random()<0.5?"cara":"coroa";
      const [a,b]=t.players;
      const winner = t.coinAssign[a]===result ? a : b;
      return { ...t, coinPhase:"flipping", coinResult:result, coinWinner:winner };
    });
    setTimeout(()=>setTie(t=>t?{...t,coinPhase:"result"}:null),3400);
  };

  // quiz: jogador clica numa resposta durante answer/second
  const quizPick = optIdx => setTie(t=>{
    if (!t || t.mode!=="quiz") return t;
    if (t.quizPhase!=="answer" && t.quizPhase!=="second") return t;
    const correct = optIdx===t.current.correct;
    const player  = t.players[t.answering];
    if (correct) {
      const scores = { ...t.scores, [player]:t.scores[player]+1 };
      return { ...t, scores, quizPhase:"reveal", resultPlayer:player };
    }
    const wrongPicks = [...(t.wrongPicks||[]), optIdx];
    if (t.quizPhase==="answer") {
      // errou na 1ª tentativa: tela vermelha e passa a vez
      const other = t.answering===0 ? 1 : 0;
      return { ...t, quizPhase:"transition", _next:"second", answering:other,
        timeLeft:5, wrongPicks,
        transText:"❌ RESPOSTA ERRADA!", transSub:`Passa a vez para ${t.players[other]}` };
    }
    // segundo também errou
    return { ...t, quizPhase:"reveal", resultPlayer:null, wrongPicks };
  });

  // quiz: avança para a próxima pergunta (ou decide o vencedor)
  const quizNext = () => setTie(t=>{
    if (!t || t.mode!=="quiz") return t;
    const [a,b]=t.players;
    if (t.scores[a]>=QUIZ_TARGET) return { ...t, quizPhase:"done", quizWinner:a };
    if (t.scores[b]>=QUIZ_TARGET) return { ...t, quizPhase:"done", quizWinner:b };
    const nextIdx=t.qIdx+1;
    if (nextIdx>=t.pool.length) {
      if (t.scores[a]>t.scores[b]) return { ...t, quizPhase:"done", quizWinner:a };
      if (t.scores[b]>t.scores[a]) return { ...t, quizPhase:"done", quizWinner:b };
      return { ...t, quizPhase:"tie" };
    }
    return { ...t, qIdx:nextIdx, current:t.pool[nextIdx], quizPhase:"buzz",
      answering:null, buzzFirst:null, timeLeft:5, wrongPicks:[], resultPlayer:null };
  });

  // buzzer: tecla 1 (esquerda) ou 9 (direita) durante a fase "buzz"
  useEffect(()=>{
    const onKey = e => {
      if (e.key!=="1" && e.key!=="9") return;
      setTie(t=>{
        if (!t || t.mode!=="quiz" || t.quizPhase!=="buzz") return t;
        const idx = e.key==="1" ? 0 : 1;
        return { ...t, quizPhase:"answer", buzzFirst:idx, answering:idx,
          timeLeft:5, wrongPicks:[] };
      });
    };
    window.addEventListener("keydown", onKey);
    return ()=>window.removeEventListener("keydown", onKey);
  }, []);

  // contagem regressiva de 5s nas fases answer/second
  useEffect(()=>{
    if (tie?.mode!=="quiz") return;
    if (tie.quizPhase!=="answer" && tie.quizPhase!=="second") return;
    if (tie.timeLeft<=0) return;
    const id = setTimeout(()=>{
      setTie(t=>{
        if (!t || t.mode!=="quiz") return t;
        if (t.quizPhase!=="answer" && t.quizPhase!=="second") return t;
        const nt = t.timeLeft-1;
        if (nt>0) return { ...t, timeLeft:nt };
        // tempo esgotou
        if (t.quizPhase==="answer") {
          const other = t.answering===0 ? 1 : 0;
          return { ...t, quizPhase:"transition", _next:"second", answering:other, timeLeft:5,
            transText:"⏰ TEMPO ACABOU!", transSub:`Passa a vez para ${t.players[other]}` };
        }
        return { ...t, quizPhase:"reveal", resultPlayer:null };
      });
    }, 1000);
    return ()=>clearTimeout(id);
  }, [tie?.mode, tie?.quizPhase, tie?.timeLeft, tie?.answering]);

  // tela vermelha de transição (3s) ao passar a vez
  useEffect(()=>{
    if (tie?.mode!=="quiz" || tie.quizPhase!=="transition") return;
    const id = setTimeout(()=>{
      setTie(t=>{
        if (!t || t.mode!=="quiz" || t.quizPhase!=="transition") return t;
        return { ...t, quizPhase: t._next || "second", timeLeft:5 };
      });
    }, 3000);
    return ()=>clearTimeout(id);
  }, [tie?.mode, tie?.quizPhase]);

  const closeTie = () => {
    const w = tie?.coinWinner || tie?.quizWinner;
    if (w) setPWin(p=>({ ...p, [tie.prizeId]:[w] }));
    setTie(null);
  };

  const addQuestion = qObj => setQuizQuestions(p=>[...p, qObj]);
  const removeQuestion = id => setQuizQuestions(p=>p.filter(x=>x.id!==id));

  return (
    <div style={{minHeight:"100vh",background:C.cream,position:"relative",
      overflow:"hidden",fontFamily:"'Fredoka One','Arial Black',cursive"}}>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@700;800;900&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        @keyframes popIn {
          0%{transform:scale(.22) rotate(-10deg);opacity:0}
          65%{transform:scale(1.12) rotate(1deg)}
          100%{transform:scale(1) rotate(0);opacity:1}
        }
        @keyframes starBounce { 0%,100%{transform:translateX(-50%) translateY(0)} 50%{transform:translateX(-50%) translateY(-4px)} }
        @keyframes titleBob {
          0%,100% { transform:translateY(0) rotate(0deg); }
          45%     { transform:translateY(-11px) rotate(-3deg); }
          70%     { transform:translateY(2px) rotate(1deg); }
        }
        @keyframes starFloat  { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-5px) scale(1.2)} }
        @keyframes goldPulse  { 0%,100%{box-shadow:0 0 0 2px rgba(212,175,55,.55)} 50%{box-shadow:0 0 0 6px rgba(212,175,55,0)} }
        /* big stars drifting down the page */
        @keyframes drift {
          from { transform: translateY(-22vh) rotate(0deg); }
          to   { transform: translateY(122vh) rotate(var(--spin)); }
        }
        /* yellow comets keep their angle while flying */
        @keyframes shootFwd {
          0%   { transform:rotate(var(--ang)) translateX(0);     opacity:0; }
          8%   { opacity:1; }
          55%  { opacity:1; }
          78%  { opacity:0; }
          100% { transform:rotate(var(--ang)) translateX(430px); opacity:0; }
        }
        /* star explosion when a number is drawn */
        @keyframes burstFly {
          0%   { transform:translate(-50%,-50%) scale(.2) rotate(0deg); opacity:0; }
          18%  { opacity:1; }
          100% { transform:translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1) rotate(var(--rot)); opacity:0; }
        }
        /* coin */
        @keyframes coinFlipCara  { from{transform:rotateY(0)} to{transform:rotateY(3600deg)} }
        @keyframes coinFlipCoroa { from{transform:rotateY(0)} to{transform:rotateY(3780deg)} }
        @keyframes resultBounce  { 0%,100%{transform:scale(1)} 35%{transform:scale(1.14)} 65%{transform:scale(.96)} }
        @keyframes floatText     { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
        @keyframes redFlash      { 0%{opacity:0;transform:scale(1.04)} 100%{opacity:1;transform:scale(1)} }
        @keyframes bigPulse      { 0%,100%{transform:scale(1)} 50%{transform:scale(1.08)} }
        .draw-btn { transition:transform .12s, box-shadow .12s; }
        .draw-btn:not(:disabled):hover { transform:translateY(-4px); box-shadow:0 10px 30px rgba(204,17,34,.5) !important; }
        .draw-btn:not(:disabled):active { transform:translateY(0); }
        .ghost { transition:background .15s; }
        .ghost:hover { background:#edeac0 !important; }
        .bn { transition:background .25s, color .25s; }
        input:focus { outline:none; border-color:${C.olive} !important; box-shadow:0 0 0 2px rgba(139,154,43,.2); }
      `}</style>

      {/* ── fixed background layer (covers viewport, always falling) ── */}
      <div aria-hidden="true" style={{position:"fixed",inset:0,pointerEvents:"none",
        overflow:"hidden",zIndex:0}}>
        {/* drifting big stars with optional centered PNG */}
        {DRIFT_STARS.map((s,i)=>(
          <div key={i} style={{position:"absolute",left:s.x,top:0,
            "--spin":`${s.spin}deg`,
            animation:`drift ${s.dur}s linear ${s.delay}s infinite`}}>
            <div style={{position:"relative",width:s.s,height:s.s}}>
              <StarSvg size={s.s} color={STAR_COLOR} opacity={s.op} rotate={0}/>
              {STAR_PNG_SRC && (
                <div style={{position:"absolute",inset:0,display:"flex",
                  alignItems:"center",justifyContent:"center"}}>
                  {STAR_PNG_TINT ? (
                    <div style={{width:s.s*0.4,height:s.s*0.4,background:STAR_COLOR,
                      opacity:Math.min(0.85,s.op*3.4),
                      WebkitMaskImage:`url(${STAR_PNG_SRC})`, maskImage:`url(${STAR_PNG_SRC})`,
                      WebkitMaskRepeat:"no-repeat", maskRepeat:"no-repeat",
                      WebkitMaskPosition:"center", maskPosition:"center",
                      WebkitMaskSize:"contain", maskSize:"contain"}}/>
                  ) : (
                    <img src={STAR_PNG_SRC} alt="" style={{width:s.s*0.4,height:s.s*0.4,
                      objectFit:"contain",opacity:Math.min(0.9,s.op*3.6)}}/>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {/* yellow comets with star heads */}
        {SHOOT.map(s=>(
          <div key={s.id} style={{position:"absolute",left:`${s.x}%`,top:`${s.y}%`,
            "--ang":`${s.angle}deg`,
            animation:`shootFwd ${s.dur}s ${s.delay}s linear infinite`,opacity:0}}>
            <div style={{position:"relative",height:s.head,display:"flex",alignItems:"center"}}>
              <div style={{width:s.len,height:s.w,borderRadius:s.w/2,
                background:`linear-gradient(to right, rgba(255,217,59,0), ${C.yellow})`}}/>
              <div style={{marginLeft:-s.w,display:"flex",alignItems:"center"}}>
                <HeadStar size={s.head} color={C.yellow}/>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── header ── */}
      <header style={{textAlign:"center",padding:"20px 16px 0",position:"relative",zIndex:10}}>
        <div style={{display:"inline-flex",alignItems:"center",gap:10,
          background:"rgba(139,154,43,.12)",borderRadius:100,padding:"5px 18px",marginBottom:9}}>
          <StarSvg size={13} color={C.olive}/>
          <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,
            fontSize:11,letterSpacing:"4px",color:C.olive,textTransform:"uppercase"}}>
            Celebração de Aniversário · 2026
          </span>
          <StarSvg size={13} color={C.olive}/>
        </div>
        <div style={{display:"flex",justifyContent:"center"}}>
          {"BINGO".split("").map((l,i)=>(
            <span key={i} style={{display:"inline-block",fontSize:"clamp(40px,8.5vw,76px)",fontWeight:900,
              color:i%2===0?C.red:C.olive,
              textShadow:"3px 3px 0 rgba(0,0,0,.1)",letterSpacing:"-1px",
              animation:"titleBob 1.9s ease-in-out infinite",
              animationDelay:`${i*0.13}s`}}>{l}</span>
          ))}
        </div>
        <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,
          fontSize:11,letterSpacing:"3px",color:C.dark,marginTop:3,textTransform:"uppercase"}}>
          Isa &amp; Bonella · 20 de Junho · Casa do Dudu
        </p>
      </header>

      {/* ── layout ── */}
      <main style={{display:"flex",flexWrap:"wrap",justifyContent:"center",
        alignItems:"flex-start",gap:14,padding:"12px 14px 48px",
        maxWidth:1280,margin:"0 auto",position:"relative",zIndex:10}}>

        {/* col 1 — sorteador */}
        <section aria-label="Sorteador"
          style={{flex:"1 1 272px",maxWidth:360,display:"flex",
            flexDirection:"column",alignItems:"center",gap:12}}>
          <div style={{background:C.dark,borderRadius:22,padding:"20px 18px",
            textAlign:"center",width:"100%",boxShadow:"0 10px 40px rgba(0,0,0,.28)"}}>
            <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,
              fontSize:11,letterSpacing:"4px",color:C.olive,marginBottom:8}}>
              NÚMERO SORTEADO
            </div>
            <div style={{height:22,display:"flex",justifyContent:"center",alignItems:"center",marginBottom:2}}>
              {!drawing&&dispNum!=null&&(
                <span aria-hidden="true" style={{fontSize:20,color:C.gold,lineHeight:1,
                  animation:"starFloat 1.4s ease-in-out infinite"}}>★</span>
              )}
            </div>
            {/* number + burst origin */}
            <div aria-live="polite" aria-atomic="true"
              style={{position:"relative",minHeight:"clamp(70px,13vw,115px)",display:"flex",
                alignItems:"center",justifyContent:"center",gap:"clamp(8px,2vw,18px)"}}>
              {/* star explosion layer (behind number) */}
              {bursts.map(b=>(
                <div key={b.id} aria-hidden="true"
                  style={{position:"absolute",left:"50%",top:"50%",width:0,height:0,
                    pointerEvents:"none",zIndex:0}}>
                  {b.parts.map((p,idx)=>(
                    <span key={idx} style={{position:"absolute",left:0,top:0,
                      "--tx":`${p.tx}px`,"--ty":`${p.ty}px`,"--rot":`${p.rot}deg`,
                      fontSize:p.size,color:p.color,lineHeight:1,
                      textShadow:`0 0 6px ${p.color}`,
                      animation:`burstFly ${p.dur}s ${p.delay}s cubic-bezier(.2,.7,.3,1) forwards`}}>★</span>
                  ))}
                </div>
              ))}
              {dispNum!=null ? (
                <>
                  <div style={{position:"relative",zIndex:1,
                    fontSize:"clamp(50px,10vw,86px)",fontWeight:900,color:C.gold,lineHeight:1}}>
                    {!drawing?colOf(dispNum):"·"}
                  </div>
                  <div style={{position:"relative",zIndex:1,width:2,flexShrink:0,
                    height:"clamp(40px,8vw,66px)",background:"rgba(212,175,55,.25)",borderRadius:1}}/>
                  <div style={{position:"relative",zIndex:1,
                    fontSize:"clamp(58px,12vw,100px)",fontWeight:900,color:C.red,lineHeight:1,
                    animation:!drawing?"popIn .44s cubic-bezier(.34,1.56,.64,1)":"none"}}>
                    {dispNum}
                  </div>
                </>
              ):(
                <div style={{fontSize:"clamp(36px,7vw,54px)",color:"#454545"}}>?</div>
              )}
            </div>
          </div>

          {called.length>1&&(
            <div aria-label="Anteriores" style={{display:"flex",gap:6,alignItems:"center",
              flexWrap:"wrap",justifyContent:"center"}}>
              <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:9,color:"#AAA",
                letterSpacing:"2px",textTransform:"uppercase",whiteSpace:"nowrap"}}>Últimos:</span>
              {called.slice(1,6).map((n,i)=>(
                <div key={n} style={{display:"flex",flexDirection:"column",alignItems:"center",opacity:1-i*.17}}>
                  <div style={{fontSize:8,fontFamily:"'Nunito',sans-serif",fontWeight:900,
                    color:C.olive,lineHeight:1,marginBottom:1}}>{colOf(n)}</div>
                  <div style={{width:34,height:34,borderRadius:"50%",display:"flex",
                    alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:900,
                    color:C.dark,background:"#fff",border:`2px solid ${C.olive}`}}>{n}</div>
                </div>
              ))}
            </div>
          )}

          <button className="draw-btn" onClick={draw} disabled={drawing||gameOver}
            style={{width:"100%",padding:"18px",fontFamily:"'Fredoka One',cursive",
              fontSize:"clamp(17px,3.3vw,22px)",letterSpacing:"1px",color:"#fff",border:"none",
              borderRadius:16,cursor:gameOver?"default":"pointer",
              background:gameOver?"#999":drawing?"#a00":C.red,
              boxShadow:!gameOver?"0 6px 22px rgba(204,17,34,.4)":"none",opacity:drawing?.82:1}}>
            {gameOver?"Fim!":drawing?"Sorteando...":"🎲 Sortear Número"}
          </button>

          <div style={{display:"flex",gap:8,width:"100%"}}>
            <div style={{flex:1,background:"#fff",borderRadius:13,padding:"10px 14px",
              boxShadow:"0 2px 8px rgba(0,0,0,.07)",display:"grid",
              gridTemplateColumns:"1fr 1fr",textAlign:"center",gap:4}}>
              <div>
                <div style={{fontSize:24,fontWeight:900,color:C.red}}>{called.length}</div>
                <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:9,color:"#BBB",
                  letterSpacing:"1px",textTransform:"uppercase"}}>Sorteados</div>
              </div>
              <div>
                <div style={{fontSize:24,fontWeight:900,color:C.olive}}>{bag.length}</div>
                <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:9,color:"#BBB",
                  letterSpacing:"1px",textTransform:"uppercase"}}>Restantes</div>
              </div>
            </div>
            <button onClick={reset} className="ghost" style={{padding:"10px 14px",
              fontFamily:"'Fredoka One',cursive",fontSize:13,background:"#fff",color:C.dark,
              border:`2px solid ${C.dark}`,borderRadius:13,cursor:"pointer",whiteSpace:"nowrap"}}>
              ⟳ Reiniciar
            </button>
          </div>
        </section>

        {/* col 2 — quadro */}
        <section aria-label="Quadro de números" style={{flex:"0 0 auto"}}>
          <div style={{background:"#fff",borderRadius:18,padding:"13px 11px",
            boxShadow:"0 4px 16px rgba(0,0,0,.08)"}}>
            <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:10,
              letterSpacing:"3px",color:"#BBB",textTransform:"uppercase",
              marginBottom:9,textAlign:"center"}}>
              Quadro de Números
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:3,marginBottom:4}}>
              {COL_LTRS.map((l,i)=>(
                <div key={l} style={{textAlign:"center",fontSize:15,fontWeight:900,
                  color:i%2===0?C.red:C.olive}}>{l}</div>
              ))}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:3,overflow:"visible"}}>
              {Array.from({length:15},(_,row)=>
                COLS.map(({lo},ci)=>{
                  const num=lo+row,hit=calledSet.has(num),isNw=num===currentNum;
                  return (
                    <div key={`${ci},${row}`} style={{position:"relative"}}>
                      {isNw&&(
                        <div aria-hidden="true" style={{position:"absolute",top:-10,left:"50%",
                          fontSize:10,color:C.gold,lineHeight:1,zIndex:5,
                          animation:"starBounce .9s ease-in-out infinite"}}>★</div>
                      )}
                      <div className="bn" style={{height:23,width:42,borderRadius:5,
                        display:"flex",alignItems:"center",justifyContent:"center",
                        fontSize:12,fontWeight:900,fontFamily:"'Nunito',sans-serif",
                        background:isNw?C.gold:hit?C.olive:"#F4F0E2",
                        color:isNw||hit?"#fff":"#C5C0B0",
                        border:`1.5px solid ${isNw?C.goldDark:hit?C.oliveDim:"#E8E4D6"}`,
                        animation:isNw?"goldPulse 1.5s ease-in-out infinite":"none"}}>
                        {num}
                      </div>
                    </div>
                  );
                })
              ).flat()}
            </div>
            <div style={{marginTop:9,display:"flex",gap:9,justifyContent:"center",flexWrap:"wrap"}}>
              {[{bg:C.gold,label:"Atual",b:C.goldDark},
                {bg:C.olive,label:"Chamado",b:C.oliveDim},
                {bg:"#F4F0E2",label:"Pendente",b:"#C5C0B0"}].map(({bg,label,b})=>(
                <div key={label} style={{display:"flex",alignItems:"center",gap:4}}>
                  <div style={{width:9,height:9,borderRadius:3,background:bg,border:`1px solid ${b}`}}/>
                  <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:9,color:"#999"}}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* col 3 — prêmios (tabs → pick one → manage its winner) */}
        <section aria-label="Prêmios" style={{flex:"1 1 300px",maxWidth:400}}>
          <div style={{background:"#fff",borderRadius:18,padding:"14px 14px",
            boxShadow:"0 4px 16px rgba(0,0,0,.08)"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7,marginBottom:12}}>
              <StarSvg size={13} color={C.gold}/>
              <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:10,
                letterSpacing:"3px",color:"#BBB",textTransform:"uppercase"}}>Prêmios</span>
              <StarSvg size={13} color={C.gold}/>
            </div>

            {/* group tabs */}
            <div role="tablist" style={{display:"flex",gap:6,marginBottom:10}}>
              {PRIZE_GROUPS.map((g,gi)=>(
                <button key={g.label} role="tab" aria-selected={gi===selGroupIdx}
                  onClick={()=>pickGroup(gi)}
                  style={{flex:1,padding:"9px 0",fontFamily:"'Fredoka One',cursive",fontSize:13,
                    borderRadius:10,border:"none",cursor:"pointer",transition:"background .15s",
                    background:gi===selGroupIdx?C.olive:"#EEF0E2",
                    color:gi===selGroupIdx?"#fff":C.oliveDim}}>
                  {g.label}
                </button>
              ))}
            </div>

            {/* prize pills (only when the group has more than one) */}
            {selGroup.items.length>1 && (
              <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:13}}>
                {selGroup.items.map(p=>{
                  const sel=p.id===selPrizeId;
                  const wc=pWin[p.id].length;
                  return (
                    <button key={p.id} onClick={()=>setSelPrizeId(p.id)}
                      aria-label={p.title}
                      style={{position:"relative",minWidth:42,padding:"8px 13px",borderRadius:10,
                        cursor:"pointer",fontFamily:"'Fredoka One',cursive",fontSize:15,
                        border:`2px solid ${sel?p.activeColor:"#E4E2D6"}`,
                        background:sel?p.activeColor:"#fff",
                        color:sel?"#fff":C.dark,transition:"all .12s"}}>
                      {pillLabel(p)}
                      {wc>0 && (
                        <span style={{position:"absolute",top:-6,right:-6,minWidth:16,height:16,
                          padding:"0 3px",borderRadius:9,background:C.red,color:"#fff",fontSize:9,
                          fontFamily:"'Nunito',sans-serif",fontWeight:900,display:"flex",
                          alignItems:"center",justifyContent:"center",
                          boxShadow:"0 1px 3px rgba(0,0,0,.3)"}}>{wc}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* selected prize — winner management */}
            <PrizeCard prize={selPrize} cs={8}
              winners={pWin[selPrize.id]} inputVal={pInp[selPrize.id]}
              onInput={v=>setPInp(prev=>({...prev,[selPrize.id]:v}))}
              onAdd={()=>addW(selPrize.id)} onRemove={n=>remW(selPrize.id,n)}
              onCoin={()=>startTie(selPrize.id)}/>

            {/* tiny summary: how many prizes already have a winner */}
            <div style={{marginTop:11,textAlign:"center",fontFamily:"'Nunito',sans-serif",
              fontWeight:800,fontSize:10,letterSpacing:"1px",color:"#BBB",textTransform:"uppercase"}}>
              {PRIZES.filter(p=>pWin[p.id].length>0).length} de {PRIZES.length} prêmios entregues
            </div>

            {/* manage quiz questions */}
            <button onClick={()=>setShowQuestions(true)} className="ghost"
              style={{width:"100%",marginTop:10,padding:"9px",fontFamily:"'Fredoka One',cursive",
                fontSize:12,background:"#fff",color:C.oliveDim,border:`2px solid ${C.olive}`,
                borderRadius:10,cursor:"pointer"}}>
              ⚙ Perguntas do quiz ({quizQuestions.length})
            </button>
          </div>
        </section>
      </main>

      {tie&&(
        <TieModal
          tie={tie}
          prizeTitle={PRIZES.find(p=>p.id===tie.prizeId)?.title??""}
          questions={quizQuestions}
          on={{ pickMode, backToMenu, coinPick, coinFlip,
                quizPick, quizNext, assignSide, startBuzz, close:closeTie }}/>
      )}

      {/* tela vermelha "TEMPO ACABOU / passa a vez" (3s) */}
      {tie?.mode==="quiz" && tie.quizPhase==="transition" && (
        <div role="alert" style={{position:"fixed",inset:0,zIndex:700,background:C.red,
          display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
          color:"#fff",textAlign:"center",padding:24,animation:"redFlash .4s ease-out"}}>
          <div style={{fontSize:"clamp(48px,12vw,90px)",lineHeight:1,marginBottom:8,
            animation:"bigPulse 1s ease-in-out infinite"}}>
            {tie.transText?.includes("TEMPO") ? "⏰" : "❌"}
          </div>
          <div style={{fontFamily:"'Fredoka One',cursive",
            fontSize:"clamp(34px,9vw,68px)",letterSpacing:1,textShadow:"3px 3px 0 rgba(0,0,0,.18)"}}>
            {tie.transText}
          </div>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,
            fontSize:"clamp(15px,3.6vw,22px)",marginTop:12,opacity:.96}}>
            {tie.transSub}
          </div>
          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,
            fontSize:13,marginTop:18,opacity:.8,letterSpacing:"2px",textTransform:"uppercase"}}>
            5 segundos para responder…
          </div>
        </div>
      )}

      {showQuestions&&(
        <QuestionManager questions={quizQuestions}
          onAdd={addQuestion} onRemove={removeQuestion}
          onClose={()=>setShowQuestions(false)}/>
      )}
    </div>
  );
}
