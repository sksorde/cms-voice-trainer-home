import { useState, useRef, useEffect, useCallback } from "react";

// ═══════════════════════════════════════════════════
// Scenarios
// ═══════════════════════════════════════════════════
const SCENARIOS = [
  { id:"coi", title:"Change of Income", desc:"Parent reports income change", icon:"💷",
    caller:{ name:"David Thompson", tone:"frustrated", voiceKey:"male_british", background:"Paying parent who lost his job 3 weeks ago. Previously earning £32,000/year. Now on Universal Credit. Has 2 children. Wants maintenance recalculated immediately." },
    caseData:{ ref:"CMS-2024-0847291", payingParent:"David Thompson", receivingParent:"Sarah Thompson", children:["Emily (8)","Jack (5)"], currentIncome:"£32,000", currentMaint:"£61.54/week", status:"Active", lastAction:"Annual review — 14/02/2026", niNumber:"AB 12 34 56 C", dob:"14/03/1987", phone:"07912 345678", address:"14 Oak Lane, Leeds LS6 3PQ", calcBasis:"Gross income", sharedCare:"0 nights", otherChildren:"None", collectionMethod:"Direct Pay", payFreq:"Weekly" },
    steps:[
      { id:"greet", label:"Verify identity", screen:"case_overview", hint:"Confirm name, DOB, NI number. Check the Case Overview screen.", fields:["ref","pp","ni","dob"] },
      { id:"reason", label:"Establish reason", screen:"case_overview", hint:"Listen for the income change. Note type and date.", fields:["status","last"] },
      { id:"income", label:"Review income", screen:"income_details", hint:"Check current gross income and calculation basis.", fields:["income","source","calcBasis"] },
      { id:"update", label:"Process change", screen:"income_action", hint:"Enter new income, effective date, and evidence type.", fields:["reason","newIncome","effDate","evidence"] },
      { id:"calc", label:"Explain calculation", screen:"income_action", hint:"Show and explain the new weekly maintenance amount.", fields:["newCalc"] },
      { id:"close", label:"Wrap up", screen:"case_overview", hint:"Summarise actions taken and next steps.", fields:["ref","status"] },
    ],
  },
  { id:"complaint", title:"Complaint Handling", desc:"Receiving parent unhappy with delays", icon:"⚠️",
    caller:{ name:"Maria Santos", tone:"angry", voiceKey:"female_british", background:"Receiving parent, no maintenance for 6 weeks. 1 child, struggling financially. Called twice before. Wants resolution." },
    caseData:{ ref:"CMS-2024-0612334", payingParent:"James Wilson", receivingParent:"Maria Santos", children:["Lucia (6)"], currentIncome:"£28,500", currentMaint:"£43.85/week", status:"Active — Collect & Pay", lastAction:"Payment missed — 08/04/2026", niNumber:"CD 56 78 90 D", dob:"22/07/1991", phone:"07834 567890", address:"8 Maple Court, Bradford BD1 2HJ", calcBasis:"Gross income", sharedCare:"0", otherChildren:"None", collectionMethod:"Collect & Pay", payFreq:"Weekly", arrears:"£263.10" },
    steps:[
      { id:"greet", label:"Verify & de-escalate", screen:"case_overview", hint:"Verify identity. Acknowledge frustration empathetically.", fields:["ref","rp","ni"] },
      { id:"review", label:"Review payments", screen:"payment_history", hint:"Check payment schedule and missed payments.", fields:["missed","arrears"] },
      { id:"explain", label:"Explain actions", screen:"payment_history", hint:"Explain enforcement options and timelines.", fields:["enforcement"] },
      { id:"complaint_log", label:"Log complaint", screen:"notes_screen", hint:"Open Notes. Log the formal complaint.", fields:["noteType","noteText"] },
      { id:"close", label:"Resolution", screen:"case_overview", hint:"Confirm actions and complaint reference.", fields:["ref","status"] },
    ],
  },
  { id:"new_app", title:"New Application", desc:"Parent setting up new case", icon:"📋",
    caller:{ name:"Priya Sharma", tone:"nervous", voiceKey:"female_young", background:"Recently separated, 1 child (age 3). First time contacting CMS. Needs gentle guidance." },
    caseData:{ ref:"NEW — Pending", payingParent:"TBC", receivingParent:"Priya Sharma", children:["Arun (3)"], currentIncome:"TBC", currentMaint:"N/A", status:"New application", lastAction:"N/A", niNumber:"EF 78 90 12 E", dob:"05/11/1994", phone:"07756 789012", address:"22 Birch Street, Leeds LS9 7TH", calcBasis:"TBC", sharedCare:"TBC", otherChildren:"TBC", collectionMethod:"TBC", payFreq:"TBC" },
    steps:[
      { id:"greet", label:"Welcome", screen:"case_overview", hint:"Welcome warmly. Explain you'll guide them.", fields:["rp","children"] },
      { id:"eligibility", label:"Eligibility", screen:"case_overview", hint:"Confirm parent with care, child's age.", fields:["rp","children","status"] },
      { id:"details", label:"Collect details", screen:"income_details", hint:"Gather applicant and paying parent info.", fields:["income","source"] },
      { id:"explain_process", label:"Explain process", screen:"notes_screen", hint:"Explain fee, HMRC tracing, timelines.", fields:["noteText"] },
      { id:"close", label:"Confirm", screen:"case_overview", hint:"Summarise and confirm contact preferences.", fields:["ref","status","phone"] },
    ],
  },
];

// ═══════════════════════════════════════════════════
// Context Analyzer — keyword + AI navigation
// ═══════════════════════════════════════════════════
const KEYWORD_RULES = [
  { keywords:["name","date of birth","ni number","national insurance","verify","security","who am i","case reference","my reference"], screen:"case_overview", fields:["ref","pp","rp","ni","dob"], guidance:"Verify the caller's identity — check name, DOB, and NI number." },
  { keywords:["income","salary","wages","earnings","job","employment","gross","net pay","lost my job","redundant","universal credit","benefits"], screen:"income_details", fields:["income","source","calcBasis"], guidance:"Review the current income details and calculation basis." },
  { keywords:["change","update","new income","recalculate","effective date","evidence","p45","employer letter"], screen:"income_action", fields:["reason","newIncome","effDate","evidence"], guidance:"Process the income change — enter new figures and evidence." },
  { keywords:["payment","missed","arrears","owe","haven't received","not been paid","collect and pay","enforcement","deduction","liability order"], screen:"payment_history", fields:["missed","arrears","enforcement"], guidance:"Review the payment history and identify missed payments." },
  { keywords:["complaint","formal","escalate","manager","unhappy","disgusted","unacceptable","log","record","note"], screen:"notes_screen", fields:["noteType","noteText"], guidance:"Log the complaint or case note with full details." },
  { keywords:["apply","application","new case","set up","start","first time","how does it work","eligibility","fee"], screen:"case_overview", fields:["rp","children","status"], guidance:"Guide the caller through the application process." },
  { keywords:["calculation","how much","weekly","amount","maintenance amount","new amount"], screen:"income_action", fields:["newCalc"], guidance:"Explain the maintenance calculation to the caller." },
  { keywords:["thank","that's all","anything else","next steps","follow up","goodbye","bye"], screen:"case_overview", fields:["ref","status"], guidance:"Wrap up — summarise actions and confirm next steps." },
];

function analyzeContext(recentText) {
  const lower = recentText.toLowerCase();
  let bestMatch = null, bestScore = 0;
  for (const rule of KEYWORD_RULES) {
    const score = rule.keywords.filter(k => lower.includes(k)).length;
    if (score > bestScore) { bestScore = score; bestMatch = rule; }
  }
  return bestMatch;
}

// ═══════════════════════════════════════════════════
// Nova Sonic Voice Hook (unchanged from v3)
// ═══════════════════════════════════════════════════
function useNovaSonic() {
  const [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  const [ready, setReady] = useState(false);
  const wsRef = useRef(null); const streamRef = useRef(null);
  const audioCtxCaptureRef = useRef(null); const audioCtxPlayRef = useRef(null);
  const workletNodeRef = useRef(null); const nextStartTimeRef = useRef(0);
  const onTranscriptRef = useRef(null); const onTurnEndRef = useRef(null);

  useEffect(() => {
    setSupported(!!navigator.mediaDevices?.getUserMedia);
    fetch('/api/health').then(r=>r.json()).then(d=>{ setReady(d.engine==='nova-sonic'&&d.credentialSource!=='not configured'); }).catch(()=>{});
    return ()=>disconnect();
  }, []);

  const createWorkletProcessor = useCallback(() => {
    const code = `class P extends AudioWorkletProcessor{constructor(){super();this.buf=[]}process(i){const d=i[0]?.[0];if(!d)return true;const r=sampleRate/16000;for(let j=0;j<d.length;j+=r){const k=Math.floor(j);if(k<d.length)this.buf.push(Math.max(-1,Math.min(1,d[k]))*32767)}while(this.buf.length>=1024){const c=this.buf.splice(0,1024);const p=new Int16Array(c);this.port.postMessage({pcm:p.buffer},[p.buffer])}return true}}registerProcessor('p',P);`;
    return URL.createObjectURL(new Blob([code],{type:'application/javascript'}));
  }, []);

  const connect = useCallback(async (systemPrompt, voiceKey) => {
    if (connected) return;
    const stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    streamRef.current = stream;
    audioCtxCaptureRef.current = new AudioContext();
    const source = audioCtxCaptureRef.current.createMediaStreamSource(stream);
    const wUrl = createWorkletProcessor();
    await audioCtxCaptureRef.current.audioWorklet.addModule(wUrl);
    URL.revokeObjectURL(wUrl);
    const wn = new AudioWorkletNode(audioCtxCaptureRef.current,'p');
    source.connect(wn); workletNodeRef.current = wn;
    audioCtxPlayRef.current = new AudioContext({sampleRate:24000});
    nextStartTimeRef.current = 0;
    const proto = location.protocol==='https:'?'wss:':'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws/voice`);
    wsRef.current = ws;
    ws.onopen = ()=>{ ws.send(JSON.stringify({type:'start_session',systemPrompt,voiceKey})); };
    ws.onmessage = (evt)=>{
      const msg = JSON.parse(evt.data);
      if(msg.type==='session_started'){ setConnected(true); setMuted(false);
        wn.port.onmessage = e=>{ if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify({type:'audio_chunk',audio:ab2b64(e.data.pcm)})); };
      }
      if(msg.type==='audio'){ playChunk(msg.audio); setSpeaking(true); }
      if(msg.type==='transcript' && onTranscriptRef.current) onTranscriptRef.current(msg.role,msg.text);
      if(msg.type==='turn_end'){ if(msg.role==='ASSISTANT') setTimeout(()=>setSpeaking(false),500); if(onTurnEndRef.current) onTurnEndRef.current(msg.role); }
    };
    ws.onerror = e=>console.error('[WS]',e);
    ws.onclose = ()=>{ setConnected(false); setMuted(true); };
  }, [connected, createWorkletProcessor]);

  const playChunk = useCallback((b64)=>{
    const ctx=audioCtxPlayRef.current; if(!ctx) return;
    const raw=atob(b64), bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    const i16=new Int16Array(bytes.buffer), f32=new Float32Array(i16.length);
    for(let i=0;i<i16.length;i++) f32[i]=i16[i]/32768;
    const buf=ctx.createBuffer(1,f32.length,24000); buf.getChannelData(0).set(f32);
    const src=ctx.createBufferSource(); src.buffer=buf; src.connect(ctx.destination);
    const now=ctx.currentTime, st=Math.max(now,nextStartTimeRef.current);
    src.start(st); nextStartTimeRef.current=st+buf.duration;
  },[]);

  const disconnect = useCallback(async()=>{
    if(wsRef.current?.readyState===WebSocket.OPEN){ wsRef.current.send(JSON.stringify({type:'end_session'})); wsRef.current.close(); }
    workletNodeRef.current?.disconnect(); streamRef.current?.getTracks().forEach(t=>t.stop());
    audioCtxCaptureRef.current?.close().catch(()=>{}); audioCtxPlayRef.current?.close().catch(()=>{});
    workletNodeRef.current=streamRef.current=audioCtxCaptureRef.current=audioCtxPlayRef.current=null;
    setConnected(false); setMuted(true); setSpeaking(false);
  },[]);

  const toggleMute = useCallback(()=>{ const t=streamRef.current?.getAudioTracks()[0]; if(t){ t.enabled=!t.enabled; setMuted(!t.enabled); } },[]);

  return { connected, muted, speaking, supported, ready, connect, disconnect, toggleMute, onTranscriptRef, onTurnEndRef };
}
function ab2b64(buf){ const b=new Uint8Array(buf); let s=''; for(let i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return btoa(s); }

// ═══════════════════════════════════════════════════
// Realistic Siebel Mock UI
// ═══════════════════════════════════════════════════
const SIEBEL_TABS = [
  { id:"case_overview", label:"Case", icon:"ti-folder" },
  { id:"income_details", label:"Income", icon:"ti-chart-bar" },
  { id:"income_action", label:"COI Action", icon:"ti-edit" },
  { id:"payment_history", label:"Payments", icon:"ti-cash" },
  { id:"notes_screen", label:"Notes", icon:"ti-file" },
];

function SiebelToolbar({ caseRef }) {
  return (
    <div style={{ background:"#1a2332", padding:"6px 12px", borderBottom:"1px solid #2a3545", display:"flex", alignItems:"center", gap:8 }}>
      <div style={{ display:"flex", gap:2 }}>
        {["File","Edit","View","Navigate","Help"].map(m=>(
          <span key={m} style={{ padding:"2px 8px", fontSize:11, color:"#8899aa", cursor:"default" }}>{m}</span>
        ))}
      </div>
      <div style={{ flex:1 }} />
      <div style={{ display:"flex", gap:4 }}>
        {["ti-search","ti-refresh","ti-bookmark","ti-settings"].map(ic=>(
          <span key={ic} style={{ width:24, height:24, display:"flex", alignItems:"center", justifyContent:"center", borderRadius:4, background:"#1e2b3d", cursor:"default" }}>
            <i className={`ti ${ic}`} style={{ fontSize:13, color:"#667788" }} aria-hidden="true" />
          </span>
        ))}
      </div>
      <span style={{ fontSize:11, color:"#4a6a8a", marginLeft:8 }}>Case: {caseRef}</span>
    </div>
  );
}

function SiebelTabs({ activeScreen, onNavigate, highlightTab }) {
  return (
    <div style={{ background:"#141d28", padding:"0 12px", display:"flex", gap:0, borderBottom:"2px solid #0d1520" }}>
      {SIEBEL_TABS.map(tab=>{
        const active = tab.id === activeScreen;
        const glow = tab.id === highlightTab && !active;
        return (
          <button key={tab.id} onClick={()=>onNavigate(tab.id)} style={{
            padding:"8px 14px", fontSize:12, border:"none", cursor:"pointer", fontFamily:"inherit",
            background: active ? "#1e2b3d" : glow ? "rgba(77,163,255,0.08)" : "transparent",
            color: active ? "#4da3ff" : glow ? "#4da3ff" : "#667788",
            borderBottom: active ? "2px solid #4da3ff" : glow ? "2px solid rgba(77,163,255,0.4)" : "2px solid transparent",
            transition:"all 0.3s", display:"flex", alignItems:"center", gap:6,
            animation: glow ? "tabGlow 1.5s ease infinite" : "none",
          }}>
            <i className={`ti ${tab.icon}`} style={{ fontSize:13 }} aria-hidden="true" />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

function HighlightField({ label, value, highlighted, tooltip }) {
  return (
    <div style={{ position:"relative", display:"flex", justifyContent:"space-between", padding:"7px 12px",
      background: highlighted ? "rgba(77,163,255,0.06)" : "transparent",
      borderLeft: highlighted ? "3px solid #4da3ff" : "3px solid transparent",
      borderRadius:4, transition:"all 0.4s", animation: highlighted ? "fieldPulse 2s ease infinite" : "none" }}>
      <span style={{ fontSize:12, color:"#5e6d7a", minWidth:140 }}>{label}</span>
      <span style={{ fontSize:12, color: highlighted ? "#4da3ff" : "#e8ecf0", fontWeight: highlighted ? 600 : 400, textAlign:"right" }}>{value}</span>
      {highlighted && tooltip && (
        <div style={{ position:"absolute", right:-8, top:"50%", transform:"translateY(-50%) translateX(100%)", background:"#4da3ff", color:"#fff", padding:"4px 10px", borderRadius:6, fontSize:11, fontWeight:600, whiteSpace:"nowrap", zIndex:5, boxShadow:"0 2px 8px rgba(77,163,255,0.3)" }}>
          <div style={{ position:"absolute", left:-4, top:"50%", transform:"translateY(-50%) rotate(45deg)", width:8, height:8, background:"#4da3ff" }} />
          {tooltip}
        </div>
      )}
    </div>
  );
}

function SiebelScreen({ screenId, caseData, highlightFields, tooltips }) {
  const hl = (f) => highlightFields.includes(f);
  const tip = (f) => hl(f) ? (tooltips[f] || null) : null;

  if (screenId === "case_overview") return (
    <div>
      <div style={{ padding:"10px 12px", background:"#141d28", borderBottom:"1px solid #1e2b3d", display:"flex", justifyContent:"space-between" }}>
        <span style={{ fontSize:13, fontWeight:500, color:"#e8ecf0" }}>Case overview — Contact details</span>
        <span style={{ fontSize:11, color:"#5e6d7a" }}>Applet: CMS Case Detail</span>
      </div>
      <div style={{ padding:"8px 0", display:"flex", flexDirection:"column", gap:1 }}>
        <HighlightField label="Case reference" value={caseData.ref} highlighted={hl("ref")} tooltip={tip("ref")} />
        <HighlightField label="Paying parent" value={caseData.payingParent} highlighted={hl("pp")} tooltip={tip("pp")} />
        <HighlightField label="Receiving parent" value={caseData.receivingParent} highlighted={hl("rp")} tooltip={tip("rp")} />
        <HighlightField label="NI number" value={caseData.niNumber} highlighted={hl("ni")} tooltip={tip("ni")} />
        <HighlightField label="Date of birth" value={caseData.dob} highlighted={hl("dob")} tooltip={tip("dob")} />
        <HighlightField label="Phone" value={caseData.phone} highlighted={hl("phone")} tooltip={tip("phone")} />
        <HighlightField label="Address" value={caseData.address} highlighted={hl("address")} />
        <HighlightField label="Children" value={caseData.children?.join(", ")} highlighted={hl("children")} tooltip={tip("children")} />
        <HighlightField label="Status" value={caseData.status} highlighted={hl("status")} tooltip={tip("status")} />
        <HighlightField label="Collection method" value={caseData.collectionMethod} highlighted={hl("collection")} />
        <HighlightField label="Current maintenance" value={caseData.currentMaint} highlighted={hl("maint")} />
        <HighlightField label="Last action" value={caseData.lastAction} highlighted={hl("last")} tooltip={tip("last")} />
      </div>
    </div>
  );
  if (screenId === "income_details") return (
    <div>
      <div style={{ padding:"10px 12px", background:"#141d28", borderBottom:"1px solid #1e2b3d" }}>
        <span style={{ fontSize:13, fontWeight:500, color:"#e8ecf0" }}>Income details</span>
      </div>
      <div style={{ padding:"8px 0", display:"flex", flexDirection:"column", gap:1 }}>
        <HighlightField label="Gross annual income" value={caseData.currentIncome} highlighted={hl("income")} tooltip={tip("income")} />
        <HighlightField label="Income source" value="HMRC — PAYE" highlighted={hl("source")} tooltip={tip("source")} />
        <HighlightField label="Calculation basis" value={caseData.calcBasis} highlighted={hl("calcBasis")} tooltip={tip("calcBasis")} />
        <HighlightField label="Tax year" value="2025/26" highlighted={false} />
        <HighlightField label="Shared care nights" value={caseData.sharedCare} highlighted={hl("sharedCare")} />
        <HighlightField label="Other children" value={caseData.otherChildren} highlighted={false} />
        <HighlightField label="Weekly liability" value={caseData.currentMaint} highlighted={hl("weekly")} />
        <HighlightField label="Payment frequency" value={caseData.payFreq} highlighted={false} />
      </div>
    </div>
  );
  if (screenId === "income_action") return (
    <div>
      <div style={{ padding:"10px 12px", background:"#141d28", borderBottom:"1px solid #1e2b3d" }}>
        <span style={{ fontSize:13, fontWeight:500, color:"#e8ecf0" }}>Change of income — Action</span>
      </div>
      <div style={{ padding:12, display:"flex", flexDirection:"column", gap:10 }}>
        {[{id:"reason",label:"Reason for change",type:"select",opts:["Job loss","New employment","Pay rise","Pay reduction","UC award"]},
          {id:"newIncome",label:"New gross annual income",type:"input",ph:"£0.00"},
          {id:"effDate",label:"Effective date",type:"input",ph:"DD/MM/YYYY"},
          {id:"evidence",label:"Evidence type",type:"select",opts:["P45","Employer letter","UC award notice","Self-assessment"]},
        ].map(f=>(
          <div key={f.id} style={{ padding:"6px 10px", borderRadius:4, borderLeft: hl(f.id)?"3px solid #4da3ff":"3px solid transparent", background: hl(f.id)?"rgba(77,163,255,0.06)":"transparent", animation: hl(f.id)?"fieldPulse 2s ease infinite":"none", transition:"all 0.4s" }}>
            <div style={{ fontSize:11, color:"#5e6d7a", marginBottom:4 }}>{f.label}</div>
            {f.type==="select" ? <select style={inputStyle}><option>Select...</option>{f.opts.map(o=><option key={o}>{o}</option>)}</select> : <input style={inputStyle} placeholder={f.ph} />}
          </div>
        ))}
        <div style={{ marginTop:8, padding:"10px 14px", background:"rgba(77,163,255,0.06)", borderRadius:6, border:"1px solid rgba(77,163,255,0.15)", animation: hl("newCalc")?"fieldPulse 2s ease infinite":"none" }}>
          <div style={{ fontSize:11, color:"#5e6d7a", marginBottom:4 }}>New calculated maintenance</div>
          <div style={{ fontSize:20, fontWeight:700, color:"#4da3ff" }}>£—/week</div>
        </div>
      </div>
    </div>
  );
  if (screenId === "payment_history") return (
    <div>
      <div style={{ padding:"10px 12px", background:"#141d28", borderBottom:"1px solid #1e2b3d" }}>
        <span style={{ fontSize:13, fontWeight:500, color:"#e8ecf0" }}>Payment history</span>
      </div>
      <div style={{ padding:"8px 12px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:4, marginBottom:6 }}>
          {["Date","Amount","Status"].map(h=><span key={h} style={{ fontSize:10, color:"#5e6d7a", textTransform:"uppercase", letterSpacing:.5 }}>{h}</span>)}
        </div>
        {[{d:"08/04",s:"Missed",m:true},{d:"01/04",s:"Missed",m:true},{d:"25/03",s:"Missed",m:true},{d:"18/03",s:"Missed",m:true},{d:"11/03",s:"Missed",m:true},{d:"04/03",s:"Missed",m:true},{d:"25/02",s:"Received"},{d:"18/02",s:"Received"}].map((r,i)=>(
          <div key={i} style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:4, padding:"5px 0", borderBottom:"1px solid rgba(255,255,255,0.04)", background: r.m&&hl("missed")?"rgba(220,60,60,0.06)":"transparent", animation: r.m&&hl("missed")?"fieldPulse 2s ease infinite":"none" }}>
            <span style={{ fontSize:12, color:"#9ba8b5" }}>{r.d}/2026</span>
            <span style={{ fontSize:12, color:"#9ba8b5" }}>£43.85</span>
            <span style={{ fontSize:11, color:r.m?"#dc3c3c":"#2a9d5c", fontWeight:600 }}>{r.s}</span>
          </div>
        ))}
        <div style={{ marginTop:10, padding:10, background:"rgba(220,60,60,0.04)", borderRadius:6, border: hl("arrears")?"1px solid rgba(220,60,60,0.3)":"1px solid transparent", animation: hl("arrears")?"fieldPulse 2s ease infinite":"none" }}>
          <div style={{ fontSize:11, color:"#5e6d7a" }}>Total arrears</div>
          <div style={{ fontSize:18, fontWeight:700, color:"#dc3c3c" }}>{caseData.arrears || "£0.00"}</div>
        </div>
        {hl("enforcement") && (
          <div style={{ marginTop:10, padding:10, background:"rgba(77,163,255,0.04)", borderRadius:6, border:"1px solid rgba(77,163,255,0.15)" }}>
            <div style={{ fontSize:11, color:"#4da3ff", marginBottom:4 }}>Enforcement options</div>
            {["Deduction from earnings order","Regular deduction order","Lump sum deduction order","Liability order","Disqualification from driving"].map(o=>(
              <div key={o} style={{ fontSize:12, color:"#9ba8b5", padding:"3px 0" }}>• {o}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
  // notes_screen
  return (
    <div>
      <div style={{ padding:"10px 12px", background:"#141d28", borderBottom:"1px solid #1e2b3d" }}>
        <span style={{ fontSize:13, fontWeight:500, color:"#e8ecf0" }}>Case notes & correspondence</span>
      </div>
      <div style={{ padding:12, display:"flex", flexDirection:"column", gap:10 }}>
        <div style={{ border: hl("noteType")||hl("noteText") ? "1px solid rgba(77,163,255,0.3)" : "1px solid #1e2b3d", borderRadius:6, padding:10, animation: hl("noteText")?"fieldPulse 2s ease infinite":"none" }}>
          <div style={{ fontSize:11, color:"#5e6d7a", marginBottom:6 }}>New note</div>
          <select style={{ ...inputStyle, marginBottom:6 }}><option>Note type...</option><option>Phone call — inbound</option><option>Complaint logged</option><option>Action taken</option></select>
          <textarea style={{ ...inputStyle, minHeight:70, resize:"vertical" }} placeholder="Enter case note..." />
        </div>
        <div style={{ fontSize:11, color:"#5e6d7a" }}>Previous notes</div>
        {[{date:"14/02/2026",type:"Annual review",text:"Standard review completed."},{date:"03/11/2025",type:"Phone call",text:"RP confirmed bank details."}].map((n,i)=>(
          <div key={i} style={{ padding:8, background:"rgba(255,255,255,0.02)", borderRadius:4, borderLeft:"3px solid #1e2b3d" }}>
            <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ fontSize:11, fontWeight:500, color:"#9ba8b5" }}>{n.type}</span><span style={{ fontSize:10, color:"#5e6d7a" }}>{n.date}</span></div>
            <div style={{ fontSize:11, color:"#5e6d7a", marginTop:2 }}>{n.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// Guidance banner
// ═══════════════════════════════════════════════════
function GuidanceBanner({ guidance, autoNavigated }) {
  if (!guidance) return null;
  return (
    <div style={{ padding:"8px 14px", background: autoNavigated ? "rgba(42,157,92,0.08)" : "rgba(77,163,255,0.06)", borderBottom:"1px solid rgba(77,163,255,0.1)", display:"flex", alignItems:"center", gap:8, animation:"slideDown 0.3s ease" }}>
      {autoNavigated && <i className="ti ti-robot" style={{ fontSize:14, color:"#2a9d5c" }} aria-hidden="true" />}
      <i className="ti ti-arrow-right" style={{ fontSize:12, color:"#4da3ff" }} aria-hidden="true" />
      <span style={{ fontSize:12, color: autoNavigated ? "#2a9d5c" : "#4da3ff", flex:1 }}>{guidance}</span>
      {autoNavigated && <span style={{ fontSize:10, color:"#5e6d7a", background:"rgba(42,157,92,0.1)", padding:"2px 8px", borderRadius:10 }}>Auto-navigated</span>}
    </div>
  );
}

// ═══════════════════════════════════════════════════
// Main component
// ═══════════════════════════════════════════════════
export default function CMSVoiceTraining() {
  const [phase, setPhase] = useState("select");
  const [scenario, setScenario] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [currentScreen, setCurrentScreen] = useState("case_overview");
  const [highlightFields, setHighlightFields] = useState([]);
  const [fieldTooltips, setFieldTooltips] = useState({});
  const [guidance, setGuidance] = useState("");
  const [autoNavigated, setAutoNavigated] = useState(false);
  const [transcripts, setTranscripts] = useState([]);
  const [currentUserText, setCurrentUserText] = useState("");
  const [currentAssistantText, setCurrentAssistantText] = useState("");
  const [recentText, setRecentText] = useState("");
  const chatEndRef = useRef(null);
  const classifyTimerRef = useRef(null);

  const voice = useNovaSonic();

  useEffect(()=>{ chatEndRef.current?.scrollIntoView({behavior:"smooth"}); },[transcripts]);

  // Wire up transcript callbacks + context analysis
  useEffect(()=>{
    voice.onTranscriptRef.current = (role, text) => {
      if (role==='USER') setCurrentUserText(p=>p+text);
      else setCurrentAssistantText(p=>p+text);
      // Accumulate recent text for context analysis
      setRecentText(p=>(p+" "+text).slice(-500));
    };
    voice.onTurnEndRef.current = (role) => {
      if (role==='USER') {
        setCurrentUserText(p=>{ if(p.trim()) setTranscripts(t=>[...t,{role:'caseworker',text:p.trim()}]); return ""; });
      } else if (role==='ASSISTANT') {
        setCurrentAssistantText(p=>{ if(p.trim()) setTranscripts(t=>[...t,{role:'caller',text:p.trim()}]); return ""; });
      }
    };
  },[]);

  // ── Keyword-based auto-navigation (runs continuously) ──
  useEffect(()=>{
    if (phase!=="training" || !recentText) return;
    const result = analyzeContext(recentText);
    if (result && result.screen !== currentScreen) {
      setCurrentScreen(result.screen);
      setHighlightFields(result.fields || []);
      setGuidance(result.guidance);
      setAutoNavigated(true);
      setTimeout(()=>setAutoNavigated(false), 3000);
    } else if (result) {
      setHighlightFields(result.fields || []);
      if (result.guidance) setGuidance(result.guidance);
    }
  }, [recentText, phase]);

  // ── AI classifier (fires at turn boundaries, debounced) ──
  useEffect(()=>{
    if (phase!=="training" || !scenario || transcripts.length < 2) return;
    if (classifyTimerRef.current) clearTimeout(classifyTimerRef.current);
    classifyTimerRef.current = setTimeout(async ()=>{
      try {
        const recent = transcripts.slice(-4).map(t=>`${t.role}: ${t.text}`).join('\n');
        const res = await fetch('/api/classify',{
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ transcript:recent, steps:scenario.steps, currentStep }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.screen) { setCurrentScreen(data.screen); setAutoNavigated(true); setTimeout(()=>setAutoNavigated(false),3000); }
          if (data.highlight) setHighlightFields(data.highlight);
          if (data.guidance) setGuidance(data.guidance);
          if (data.step !== undefined && data.step !== currentStep) setCurrentStep(data.step);
        }
      } catch {}
    }, 2000); // 2s debounce after turn end
    return ()=>clearTimeout(classifyTimerRef.current);
  }, [transcripts.length, phase]);

  const startScenario = (s)=>{ setScenario(s); setPhase("briefing"); setCurrentStep(0); setTranscripts([]); setCurrentScreen(s.steps[0].screen); setHighlightFields(s.steps[0].fields||[]); setGuidance(s.steps[0].hint); };

  const buildSystemPrompt = (sc) => `You are roleplaying as ${sc.caller.name}, calling the UK Child Maintenance Service.
CALLER: ${sc.caller.name}, tone: ${sc.caller.tone}. ${sc.caller.background}
CASE: ${JSON.stringify(sc.caseData)}
RULES: Stay in character. Short sentences (1-3). Tone: ${sc.caller.tone}. Start by introducing yourself and why you're calling. Never prefix with your name. No brackets or metadata.`;

  const beginTraining = async ()=>{
    setPhase("training"); setTranscripts([]); setCurrentUserText(""); setCurrentAssistantText(""); setRecentText("");
    const s = scenario;
    setCurrentScreen(s.steps[0].screen); setHighlightFields(s.steps[0].fields||[]); setGuidance(s.steps[0].hint);
    await voice.connect(buildSystemPrompt(s), s.caller.voiceKey);
  };
  const endTraining = async ()=>{ await voice.disconnect(); setPhase("review"); };

  const navigateScreen = (screenId)=>{ setCurrentScreen(screenId); setAutoNavigated(false);
    const step = scenario?.steps.find(s=>s.screen===screenId);
    if(step){ setHighlightFields(step.fields||[]); setGuidance(step.hint); }
  };

  // ── Select ──
  if (phase==="select") return (
    <div style={rootStyle}><style>{cssVars}</style>
      <div style={{ maxWidth:720, margin:"0 auto", padding:"40px 20px" }}>
        <div style={{ marginBottom:40 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
            <div style={{ width:8, height:8, borderRadius:"50%", background:"#4da3ff", boxShadow:"0 0 12px #4da3ff" }} />
            <span style={{ fontSize:11, letterSpacing:2, textTransform:"uppercase", color:"#4da3ff" }}>CMS AI Factory</span>
          </div>
          <h1 style={{ fontSize:28, fontWeight:700, color:"#e8ecf0", margin:0 }}>Voice training simulator</h1>
          <p style={{ fontSize:14, color:"#5e6d7a", marginTop:8, lineHeight:1.6 }}>Real-time voice training with AI-driven Siebel navigation. The system watches the conversation and guides you to the right screens automatically.</p>
          <div style={{ marginTop:12, display:"flex", gap:8, flexWrap:"wrap" }}>
            <Badge ok={voice.ready} label={voice.ready?"Nova Sonic ready":"Not configured"} />
            <Badge ok={voice.supported} label={voice.supported?"Mic available":"Needs HTTPS"} />
          </div>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {SCENARIOS.map(s=>(
            <button key={s.id} onClick={()=>startScenario(s)} style={cardBtn}>
              <div style={{ display:"flex", alignItems:"flex-start", gap:16 }}>
                <span style={{ fontSize:28 }}>{s.icon}</span>
                <div style={{ flex:1, textAlign:"left" }}>
                  <div style={{ fontSize:15, fontWeight:600, color:"#e8ecf0", marginBottom:3 }}>{s.title}</div>
                  <div style={{ fontSize:12, color:"#5e6d7a", lineHeight:1.5 }}>{s.desc}</div>
                  <div style={{ marginTop:8, display:"flex", gap:6, flexWrap:"wrap" }}>
                    <span style={tag}>{s.caller.name}</span>
                    <span style={{ ...tag, ...toneColor(s.caller.tone) }}>{s.caller.tone}</span>
                    <span style={tag}>{s.steps.length} steps</span>
                  </div>
                </div>
                <span style={{ color:"#4da3ff", fontSize:18 }}>→</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // ── Briefing ──
  if (phase==="briefing") return (
    <div style={rootStyle}><style>{cssVars}</style>
      <div style={{ maxWidth:640, margin:"0 auto", padding:"32px 20px" }}>
        <button onClick={()=>setPhase("select")} style={backBtn}>← Back</button>
        <div style={{ display:"flex", gap:12, marginBottom:20 }}><span style={{ fontSize:32 }}>{scenario.icon}</span><div><h2 style={{ fontSize:22, fontWeight:700, color:"#e8ecf0", margin:0 }}>{scenario.title}</h2><span style={{ fontSize:12, color:"#5e6d7a" }}>Briefing</span></div></div>
        <div style={section}><div style={secTitle}>Caller</div><div style={{ fontSize:13, color:"#9ba8b5", lineHeight:1.7 }}><strong style={{ color:"#e8ecf0" }}>{scenario.caller.name}</strong> — {scenario.caller.background}</div></div>
        <div style={section}><div style={secTitle}>Steps</div>{scenario.steps.map((s,i)=>(<div key={i} style={{ display:"flex", gap:10, marginBottom:6 }}><div style={{ width:22, height:22, borderRadius:"50%", background:"rgba(77,163,255,0.1)", color:"#4da3ff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, flexShrink:0 }}>{i+1}</div><div><div style={{ fontSize:13, fontWeight:600, color:"#e8ecf0" }}>{s.label}</div><div style={{ fontSize:11, color:"#5e6d7a", marginTop:2 }}>{s.hint}</div></div></div>))}</div>
        <div style={{ ...section, background:"rgba(42,157,92,0.04)", borderColor:"rgba(42,157,92,0.15)" }}><div style={{ ...secTitle, color:"#2a9d5c" }}>AI navigation</div><div style={{ fontSize:12, color:"#9ba8b5", lineHeight:1.7 }}>The system watches the conversation in real-time and automatically navigates to the correct Siebel screen. Fields relevant to the current topic are highlighted with tooltips showing what to check. You can also click tabs manually.</div></div>
        <button onClick={beginTraining} style={primaryBtn}><span style={{ width:10, height:10, borderRadius:"50%", background:"#2a9d5c", marginRight:8, boxShadow:"0 0 8px #2a9d5c", display:"inline-block" }} />Start training call</button>
      </div>
    </div>
  );

  // ── Review ──
  if (phase==="review") return (
    <div style={rootStyle}><style>{cssVars}</style>
      <div style={{ maxWidth:640, margin:"0 auto", padding:"32px 20px" }}>
        <h2 style={{ fontSize:22, fontWeight:700, color:"#e8ecf0", marginBottom:4 }}>Review</h2>
        <p style={{ fontSize:13, color:"#5e6d7a", marginBottom:20 }}>{scenario.title} — {scenario.caller.name}</p>
        <div style={section}><div style={secTitle}>Transcript</div>{transcripts.map((t,i)=>(<div key={i} style={{ marginBottom:6 }}><span style={{ fontSize:11, fontWeight:600, color: t.role==='caseworker'?"#4da3ff":"#e8ecf0" }}>{t.role==='caseworker'?'You':scenario.caller.name}:</span><span style={{ fontSize:12, color:"#9ba8b5", marginLeft:6 }}>{t.text}</span></div>))}{!transcripts.length&&<div style={{ fontSize:12, color:"#5e6d7a", fontStyle:"italic" }}>No transcript</div>}</div>
        <div style={{ display:"flex", gap:10 }}>
          <button onClick={()=>startScenario(scenario)} style={{ ...primaryBtn, flex:1 }}>Retry</button>
          <button onClick={()=>setPhase("select")} style={{ flex:1, padding:"14px 0", background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:10, color:"#9ba8b5", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Choose another</button>
        </div>
      </div>
    </div>
  );

  // ── Training (split view) ──
  return (
    <div style={rootStyle}><style>{cssVars}</style>
      <div style={{ display:"flex", height:"100%", minHeight:600 }}>
        {/* Left: call */}
        <div style={{ flex:"1 1 50%", display:"flex", flexDirection:"column", borderRight:"1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ padding:"8px 16px", borderBottom:"1px solid rgba(255,255,255,0.08)", display:"flex", gap:4, flexWrap:"wrap" }}>
            {scenario.steps.map((s,i)=>(
              <button key={i} onClick={()=>{ setCurrentStep(i); navigateScreen(s.screen); }} style={{ padding:"3px 10px", borderRadius:12, fontSize:11, fontWeight:i===currentStep?700:400, background:i<currentStep?"rgba(42,157,92,0.15)":i===currentStep?"rgba(77,163,255,0.1)":"rgba(255,255,255,0.04)", color:i<currentStep?"#2a9d5c":i===currentStep?"#4da3ff":"#5e6d7a", border:"none", cursor:"pointer", fontFamily:"inherit", whiteSpace:"nowrap" }}>{i+1}. {s.label}</button>
            ))}
          </div>
          <div style={{ padding:"8px 16px", background:"rgba(77,163,255,0.05)", borderBottom:"1px solid rgba(255,255,255,0.05)" }}>
            <div style={{ fontSize:11, color:"#4da3ff" }}><strong>HINT:</strong> {scenario.steps[currentStep]?.hint}</div>
          </div>
          <div style={{ flex:1, overflow:"auto", padding:16, display:"flex", flexDirection:"column", gap:10 }}>
            {transcripts.map((t,i)=>(
              <div key={i} style={{ display:"flex", justifyContent:t.role==="caseworker"?"flex-end":"flex-start" }}>
                <div style={{ maxWidth:"80%", padding:"10px 14px", borderRadius:12, fontSize:13, lineHeight:1.6, background:t.role==="caseworker"?"rgba(77,163,255,0.1)":"rgba(255,255,255,0.04)", color:t.role==="caseworker"?"#4da3ff":"#e8ecf0", borderBottomRightRadius:t.role==="caseworker"?2:12, borderBottomLeftRadius:t.role==="caseworker"?12:2 }}>
                  <div style={{ fontSize:10, color:"#5e6d7a", marginBottom:3 }}>{t.role==="caseworker"?"You":scenario.caller.name}</div>
                  {t.text}
                </div>
              </div>
            ))}
            {currentAssistantText&&(<div style={{ display:"flex" }}><div style={{ maxWidth:"80%", padding:"10px 14px", borderRadius:12, fontSize:13, lineHeight:1.6, background:"rgba(255,255,255,0.04)", color:"#e8ecf0", opacity:.7, borderBottomLeftRadius:2 }}><div style={{ fontSize:10, color:"#2a9d5c", marginBottom:3, display:"flex", alignItems:"center", gap:4 }}><span style={{ width:6, height:6, borderRadius:"50%", background:"#2a9d5c", animation:"pulse 1s ease infinite" }} />{scenario.caller.name} speaking...</div>{currentAssistantText}</div></div>)}
            {currentUserText&&(<div style={{ display:"flex", justifyContent:"flex-end" }}><div style={{ maxWidth:"80%", padding:"10px 14px", borderRadius:12, fontSize:13, background:"rgba(77,163,255,0.1)", color:"#4da3ff", opacity:.7, borderBottomRightRadius:2 }}><div style={{ fontSize:10, marginBottom:3 }}>You</div>{currentUserText}</div></div>)}
            <div ref={chatEndRef} />
          </div>
          <div style={{ padding:"12px 16px", borderTop:"1px solid rgba(255,255,255,0.08)", display:"flex", gap:10, alignItems:"center" }}>
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <div style={{ width:8, height:8, borderRadius:"50%", background:voice.connected?"#2a9d5c":"#5e6d7a", boxShadow:voice.connected?"0 0 8px #2a9d5c":"none" }} />
              <span style={{ fontSize:11, color:voice.connected?"#2a9d5c":"#5e6d7a" }}>{voice.connected?"Live":"Off"}</span>
            </div>
            <button onClick={voice.toggleMute} disabled={!voice.connected} style={{ width:44, height:44, borderRadius:"50%", border:"none", cursor:voice.connected?"pointer":"default", background:voice.muted?"rgba(220,60,60,0.15)":"#2a9d5c", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:!voice.muted?"0 0 16px rgba(42,157,92,0.4)":"none", opacity:voice.connected?1:.3 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={voice.muted?"#dc3c3c":"#fff"} strokeWidth="2" strokeLinecap="round"><rect x="9" y="1" width="6" height="14" rx="3"/><path d="M5 10a7 7 0 0014 0"/><line x1="12" y1="21" x2="12" y2="17"/>{voice.muted&&<line x1="2" y1="2" x2="22" y2="22" strokeWidth="2.5"/>}</svg>
            </button>
            <span style={{ fontSize:12, color:voice.muted?"#dc6060":"#2a9d5c", flex:1 }}>{voice.muted?"Muted":"Speak naturally"}</span>
            {voice.speaking&&<div style={{ display:"flex", gap:2 }}>{[0,1,2,3,4].map(i=><div key={i} style={{ width:3, height:4+Math.random()*12, borderRadius:1.5, background:"#4da3ff", animation:`pulse ${.5+i*.1}s ease infinite` }} />)}<span style={{ fontSize:11, color:"#4da3ff", marginLeft:4 }}>Speaking</span></div>}
            <button onClick={endTraining} style={{ padding:"8px 14px", background:"rgba(220,60,60,0.1)", border:"1px solid rgba(220,60,60,0.3)", borderRadius:8, color:"#dc3c3c", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>End</button>
          </div>
        </div>

        {/* Right: Siebel */}
        <div style={{ flex:"1 1 50%", display:"flex", flexDirection:"column", background:"#0f1620", minWidth:280 }}>
          <SiebelToolbar caseRef={scenario.caseData.ref} />
          <SiebelTabs activeScreen={currentScreen} onNavigate={navigateScreen} highlightTab={autoNavigated ? currentScreen : null} />
          <GuidanceBanner guidance={guidance} autoNavigated={autoNavigated} />
          <div style={{ flex:1, overflow:"auto" }}>
            <SiebelScreen screenId={currentScreen} caseData={scenario.caseData} highlightFields={highlightFields} tooltips={fieldTooltips} />
          </div>
          <div style={{ padding:"6px 12px", borderTop:"1px solid #1e2b3d", display:"flex", alignItems:"center", gap:6, background:"#0d1520" }}>
            <div style={{ width:6, height:6, borderRadius:"50%", background:"#4da3ff" }} />
            <span style={{ fontSize:11, color:"#5e6d7a" }}>View: <strong style={{ color:"#9ba8b5" }}>{SIEBEL_TABS.find(t=>t.id===currentScreen)?.label}</strong></span>
            <span style={{ flex:1 }} />
            <span style={{ fontSize:10, color:"#5e6d7a" }}>Applet: CMS {currentScreen.replace(/_/g," ")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Badge({ ok, label }) { return <div style={{ padding:"4px 10px", borderRadius:20, fontSize:11, fontWeight:600, background:ok?"rgba(42,157,92,0.12)":"rgba(220,160,60,0.12)", color:ok?"#2a9d5c":"#dca040", display:"flex", alignItems:"center", gap:6 }}><div style={{ width:6, height:6, borderRadius:"50%", background:ok?"#2a9d5c":"#dca040" }} />{label}</div>; }

const inputStyle = { width:"100%", padding:"6px 8px", background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:4, color:"#9ba8b5", fontSize:12, boxSizing:"border-box", fontFamily:"inherit" };
const cssVars = `
  :root { --bg:#0c1117; }
  @keyframes pulse { 0%,100%{opacity:.4;transform:scale(1)} 50%{opacity:1;transform:scale(1.15)} }
  @keyframes fieldPulse { 0%,100%{border-left-color:rgba(77,163,255,0.3)} 50%{border-left-color:rgba(77,163,255,1)} }
  @keyframes tabGlow { 0%,100%{background:rgba(77,163,255,0.05)} 50%{background:rgba(77,163,255,0.15)} }
  @keyframes slideDown { from{opacity:0;transform:translateY(-4px)} to{opacity:1;transform:translateY(0)} }
  input:focus,textarea:focus,select:focus{border-color:#4da3ff!important;outline:none}
  select option{background:#1a2332;color:#9ba8b5}
  ::-webkit-scrollbar{width:5px} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:3px}
`;
const rootStyle = { background:"#0c1117", color:"#9ba8b5", fontFamily:"'SF Pro Text',-apple-system,BlinkMacSystemFont,sans-serif", minHeight:"100vh", fontSize:13 };
const cardBtn = { display:"block", width:"100%", padding:"18px 20px", background:"#111921", border:"1px solid rgba(255,255,255,0.08)", borderRadius:12, cursor:"pointer", fontFamily:"inherit" };
const tag = { fontSize:10, padding:"2px 8px", borderRadius:10, background:"rgba(255,255,255,0.05)", color:"#5e6d7a" };
const toneColor = t=>({ background:t==="angry"?"rgba(220,60,60,0.1)":t==="frustrated"?"rgba(220,160,60,0.1)":"rgba(60,160,220,0.1)", color:t==="angry"?"#dc6060":t==="frustrated"?"#dca040":"#60b0dc" });
const backBtn = { background:"none", border:"none", color:"#5e6d7a", fontSize:12, cursor:"pointer", marginBottom:16, padding:0, fontFamily:"inherit" };
const section = { background:"#111921", border:"1px solid rgba(255,255,255,0.08)", borderRadius:10, padding:16, marginBottom:12 };
const secTitle = { fontSize:11, textTransform:"uppercase", letterSpacing:1, color:"#4da3ff", marginBottom:8 };
const primaryBtn = { width:"100%", padding:"14px 0", background:"#4da3ff", border:"none", borderRadius:10, color:"#fff", fontSize:14, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"inherit" };
