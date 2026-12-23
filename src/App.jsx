import React, { useState, useMemo, useEffect, useRef } from 'react'

import { dbLoad, dbSave } from './db.js'

const MEMORY_KEY = "hhb_memory_v1"

// Sync code — stored in localStorage, used as Supabase storage key
var _syncCode = { v: (function(){ try { return localStorage.getItem("hhb_sync_code") || "hhb_shared_v1"; } catch { return "hhb_shared_v1"; } })() };
function setSyncCodeLS(c) { _syncCode.v = c; try { localStorage.setItem("hhb_sync_code", c); } catch {} }

async function loadShared(def) { return dbLoad(_syncCode.v, def) }
async function saveShared(data) { return dbSave(_syncCode.v, data) }
async function loadMemory() { return dbLoad(MEMORY_KEY, {}) }
async function saveMemory(mem) { return dbSave(MEMORY_KEY, mem) }

// Normalize description to a stable memory key — uppercase + strip all digits
// "ALBERT HEIJN 1094" and "ALBERT HEIJN 1702" both become "ALBERT HEIJN"
function memKey(desc) {
  return (desc||"")
    .toUpperCase()
    .replace(/[0-9]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}
// Legacy normalization for backward-compatibility with previously stored keys
function memKeyLegacy(desc) {
  return (desc||"")
    .toLowerCase()
    .replace(/[0-9]{4,}/g, "")
    .replace(/[0-9]+,[0-9]+/g, "")
    .replace(/\d+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

// Users
const DIRK    = { id:"dirk",    name:"Dirk",    color:"var(--dirk)",    light:"var(--dirk-l)",    border:"var(--dirk-b)"    };
const SHELLEY = { id:"shelley", name:"Shelley", color:"var(--shelley)", light:"var(--shelley-l)", border:"var(--shelley-b)" };
const USERS   = [DIRK, SHELLEY];
const MONTHS  = ["Januari","Februari","Maart","April","Mei","Juni","Juli","Augustus","September","Oktober","November","December"];
const MONTHS_S = ["Jan","Feb","Mrt","Apr","Mei","Jun","Jul","Aug","Sep","Okt","Nov","Dec"];

var _privacy = { mode: false };
function fmt(n) {
  if (_privacy.mode) return "•••";
  return new Intl.NumberFormat("nl-NL",{style:"currency",currency:"EUR"}).format(n||0);
}
function newId() { return Math.random().toString(36).slice(2,9); }

// Defaults
const DEFAULT_GROUPS = [
  { id:"samen_vast", label:"Vaste lasten samen" },
  { id:"samen_var",  label:"Variabele lasten samen" },
  { id:"dirk",       label:"Eigen lasten Dirk" },
  { id:"shelley",    label:"Eigen lasten Shelley" },
];

const DEFAULT_POSTS = [
  { id:"huur",      group:"samen_vast", label:"Huur/Hypotheek",       planned:870    },
  { id:"energie",   group:"samen_vast", label:"Energie / Gas",        planned:87     },
  { id:"vitens",    group:"samen_vast", label:"Vitens",               planned:19     },
  { id:"kpn",       group:"samen_vast", label:"Internet KPN",         planned:58     },
  { id:"nlziet",    group:"samen_vast", label:"NL Ziet",              planned:9.90   },
  { id:"spotify",   group:"samen_vast", label:"Spotify",              planned:18     },
  { id:"videoland", group:"samen_vast", label:"Videoland",            planned:3.96   },
  { id:"vodafone",  group:"samen_vast", label:"Vodafone",             planned:52     },
  { id:"autoverzk", group:"samen_vast", label:"Auto verzekering",     planned:25     },
  { id:"zorgverzk", group:"samen_vast", label:"Zorgverzekering",      planned:313.60 },
  { id:"klaverbl",  group:"samen_vast", label:"Klaverblad inboedel",  planned:12     },
  { id:"gezrek",    group:"samen_vast", label:"Gezamenlijke rekening",planned:4.80   },
  { id:"wegenb",    group:"samen_vast", label:"Wegenbelasting",       planned:52     },
  { id:"anwb",      group:"samen_vast", label:"Pechhulp ANWB",        planned:9.20   },
  { id:"kinderopv", group:"samen_vast", label:"Kinderopvang",         planned:1140   },
  { id:"diggy",     group:"samen_vast", label:"Brokken Diggy",        planned:28     },
  { id:"boodschap", group:"samen_var",  label:"Boodschappen",         planned:550    },
  { id:"brandstof", group:"samen_var",  label:"Brandstof",            planned:100    },
  { id:"uitjes",    group:"samen_var",  label:"Uitjes / Uit eten",    planned:150    },
  { id:"maeve",     group:"samen_var",  label:"Gezondheid Maeve",     planned:50     },
  { id:"overig_s",  group:"samen_var",  label:"Overig samen",         planned:50     },
  { id:"duo_d",     group:"dirk",       label:"DUO",                  planned:45.41  },
  { id:"sport_d",   group:"dirk",       label:"Sporten",              planned:43     },
  { id:"dela_d",    group:"dirk",       label:"Dela",                 planned:15.48  },
  { id:"bank_d",    group:"dirk",       label:"Bankkosten",           planned:5.45   },
  { id:"bitease",   group:"dirk",       label:"BitEase",              planned:8.99   },
  { id:"var_d",     group:"dirk",       label:"Variabel Dirk",        planned:150    },
  { id:"sport_s",   group:"shelley",    label:"Sporten",              planned:35.50  },
  { id:"dela_s",    group:"shelley",    label:"Dela",                 planned:15.80  },
  { id:"bank_s",    group:"shelley",    label:"Bankkosten",           planned:3.45   },
  { id:"var_s",     group:"shelley",    label:"Variabel Shelley",     planned:150    },
];

const DEFAULT_SPAAR = [
  { id:"sp_d1", owner:"dirk",    label:"Spaarrekening",   planned:150, type:"eigen"         },
  { id:"sp_d2", owner:"dirk",    label:"Vakantie",        planned:75,  type:"sparen"        },
  { id:"sp_d3", owner:"dirk",    label:"Buffer",          planned:75,  type:"sparen"        },
  { id:"sp_d4", owner:"dirk",    label:"Maeve potje",     planned:75,  type:"sparen"        },
  { id:"sp_d5", owner:"dirk",    label:"Beleggen",        planned:250, type:"beleggen"      },
  { id:"sp_d6", owner:"dirk",    label:"Crypto",          planned:25,  type:"beleggen"      },
  { id:"sp_s1", owner:"shelley", label:"Spaarrekening",   planned:50,  type:"eigen"         },
  { id:"sp_s2", owner:"shelley", label:"Maeve spaarrek.", planned:25,  type:"sparen"        },
  { id:"sp_s3", owner:"shelley", label:"By Bae",          planned:50,  type:"sparen"        },
  { id:"sp_k1", owner:"samen",   label:"Kinderopvang",    planned:0,   type:"kinderopvang"  },
];

const DEFAULT_DATA = {
  inkomen: { dirk:0, shelley:0, extra:[] },
  groups:  DEFAULT_GROUPS,
  months:  {},
  spaar:   {},
};

// Herstel null labels/owners in spaar data (was beschadigd door een oude bug in updateSpaar)
function repairSpaarData(data) {
  var spaar = data.spaar || {};
  var changed = false;
  var newSpaar = {};
  Object.keys(spaar).forEach(function(mk) {
    var arr = spaar[mk];
    if (!Array.isArray(arr)) { newSpaar[mk] = arr; return; }
    var fixed = arr.map(function(p) {
      var needsRepair = p.label == null || p.owner == null || p.type == null;
      var needsEigenMigration = p.type === "sparen" && p.label === "Spaarrekening";
      if (!needsRepair && !needsEigenMigration) return p;
      changed = true;
      var def = DEFAULT_SPAAR.find(function(x){ return x.id === p.id; });
      var result = Object.assign({}, p, {
        label: p.label != null ? p.label : (def ? def.label : "Potje"),
        owner: p.owner != null ? p.owner : (def ? def.owner : "dirk"),
        type:  p.type  != null ? p.type  : (def ? def.type  : "sparen"),
      });
      if (result.label === "Spaarrekening" && result.type === "sparen") result.type = "eigen";
      return result;
    });
    // Add kinderopvang item if missing (newly introduced default; only inject once)
    if (!fixed.find(function(p){ return p.type === "kinderopvang"; })) {
      var kdv = DEFAULT_SPAAR.find(function(d){ return d.type === "kinderopvang"; });
      if (kdv) { fixed = fixed.concat([Object.assign({}, kdv, { actual: null })]); changed = true; }
    }
    newSpaar[mk] = fixed;
  });
  if (!changed) return data;
  return Object.assign({}, data, { spaar: newSpaar });
}

// Transaction classification
function classifyTx(code, name, omschr) {
  const c = (code||"").toLowerCase();
  const nd = (name+" "+omschr).toLowerCase();
  if (c === "tb") {
    if (/spaar|vakantie|buffer|maeve|beleggen|crypto|spaargeld/i.test(nd)) return "spaar";
    if (/bello|shelley/i.test(nd)) return "overboeking_partner";
    return "overboeking_eigen";
  }
  if (c === "cc") return "creditcard";
  if (c === "db") return "bankkosten";
  if (c === "ba" && nd.includes("retour")) return "retour";
  return "uitgave";
}

const TX_INFO = {
  spaar:               { label:"Spaartransactie",     hint:"Naar spaar/belegrekening",           def:"overslaan"     },
  overboeking_partner: { label:"Overboeking partner", hint:"Naar gezamenlijk of Shelley",        def:"overslaan"     },
  overboeking_eigen:   { label:"Eigen overboeking",   hint:"Naar eigen rekening",                def:"vragen"        },
  creditcard:          { label:"Creditcardbetaling",  hint:"Samengestelde betaling",             def:"vragen"        },
  bankkosten:          { label:"Bankkosten",          hint:"Rabobank kaart/rekening kosten",     def:"categoriseren" },
  retour:              { label:"Retour",              hint:"Geld terug ontvangen",               def:"overslaan"     },
  uitgave:             { label:"Gewone uitgave",      hint:"Normale betaling, AI categoriseert", def:"categoriseren" },
};

// CSV Parser
function parseRabobank(text) {
  const lines = text.split(/\r?\n/).filter(function(l){ return l.trim(); });
  function parseLine(line) {
    var r = [], cur = "", inQ = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') { inQ = !inQ; }
      else if (ch === ',' && !inQ) { r.push(cur.trim()); cur = ""; }
      else { cur += ch; }
    }
    r.push(cur.trim());
    return r;
  }
  var si = lines[0].toLowerCase().includes("iban") ? 1 : 0;
  return lines.slice(si).filter(function(l){ return l.trim(); }).map(function(line, i) {
    var r = parseLine(line);
    if (r.length < 7) return null;
    var rawAmt   = (r[6]||"").replace(",",".").replace(/[^0-9.\-+]/g,"");
    var amount   = Math.abs(parseFloat(rawAmt)||0);
    var isCredit = rawAmt.startsWith("+") || parseFloat(rawAmt) > 0;
    var code     = r[13]||"";
    var name     = r[9]||"";
    var omschr   = r[19]||"";
    var iban     = (r[8]||"").replace(/\s+/g,"").toUpperCase();
    var desc     = [name, omschr].filter(function(s){ return s.trim(); }).join(" / ").slice(0, 120);
    var txClass  = classifyTx(code, name, omschr);
    return { id:newId(), desc:desc, name:name, iban:iban, amount:amount, isCredit:isCredit, date:r[4]||"", code:code, txClass:txClass };
  }).filter(function(r){ return r && r.amount > 0 && !r.isCredit; });
}

// AI Categorizer
// Keyword fallback categorizer
var KW = [
  {w:["huur","hypotheek"],           id:"huur"},
  {w:["vitens"],                     id:"vitens"},
  {w:["eneco","vattenfall","essent","nuon"], id:"energie"},
  {w:["kpn","ziggo"],                id:"kpn"},
  {w:["nlziet","nl ziet"],           id:"nlziet"},
  {w:["spotify"],                    id:"spotify"},
  {w:["videoland"],                  id:"videoland"},
  {w:["vodafone"],                   id:"vodafone"},
  {w:["asr","zorgverzekering"],      id:"zorgverzk"},
  {w:["klaverblad"],                 id:"klaverbl"},
  {w:["anwb"],                       id:"anwb"},
  {w:["wegenbelasting","rdw"],       id:"wegenb"},
  {w:["autoverzekering","abn auto"], id:"autoverzk"},
  {w:["shell","tinq","tango","brandstof","esso","bp "], id:"brandstof"},
  {w:["kinderopvang","bso","kdv"],   id:"kinderopv"},
  {w:["diggy","dierenarts"],         id:"diggy"},
  {w:["albert heijn","bck*ah","ah to go","jumbo","lidl","aldi","plus tiel","plus supermarkt","spar ","foodmaster","slagerij"], id:"boodschap"},
  {w:["restaurant","cafe","thuisbezorgd","uber eats","deliveroo","mcdonalds","maassilo","posttheater","venue "], id:"uitjes"},
  {w:["duo ","studieschuld"],        id:"duo_d"},
  {w:["dela"],                       id:"dela_d"},
  {w:["fitnessclub","basic-fit","fitness","multisafepay"], id:"sport_d"},
  {w:["bitease"],                    id:"bitease"},
];

function kwMatch(desc, posts, rules) {
  var d = (desc||"").toLowerCase();
  var ruleSet = rules || KW;
  for (var i=0; i<ruleSet.length; i++) {
    for (var j=0; j<ruleSet[i].w.length; j++) {
      if (d.indexOf(ruleSet[i].w[j]) !== -1) {
        if (posts.find(function(p){ return p.id===ruleSet[i].id; })) return ruleSet[i].id;
      }
    }
  }
  return "__onbekend__";
}

// Optional Claude Haiku categorization for unrecognized transactions
// Requires VITE_ANTHROPIC_KEY in .env
async function callHaiku(unknownTxs, posts) {
  var key = import.meta.env.VITE_ANTHROPIC_KEY;
  if (!key || !unknownTxs.length) return null;
  try {
    var postList = posts.map(function(p){ return p.id+": "+p.label; }).join("\n");
    var resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 512,
        system: "Je bent een assistent die bankafschriften categoriseert voor een Nederlands huishoudbudget. Antwoord alleen via de tool.",
        messages: [{ role: "user", content: "Categoriseer deze transacties:\n"+unknownTxs.map(function(t,i){ return i+". "+t.desc+" (€"+t.amount+")"; }).join("\n")+"\n\nBeschikbare posten:\n"+postList }],
        tools: [{ name: "assign", description: "Wijs posten toe", input_schema: { type:"object", properties: { assignments: { type:"array", items: { type:"object", properties: { index:{type:"number"}, post_id:{type:"string",enum:posts.map(function(p){return p.id;})} }, required:["index","post_id"] } } }, required:["assignments"] } }],
        tool_choice: { type:"tool", name:"assign" }
      })
    });
    if (!resp.ok) return null;
    var data = await resp.json();
    var tool = data.content && data.content.find(function(c){ return c.type==="tool_use"; });
    return tool ? tool.input.assignments : null;
  } catch(e) { return null; }
}

function aiCategorize(transactions, posts) {
  if (!transactions.length) return [];
  var kwResults = transactions.map(function(t,i){ return {index:i, postId:kwMatch(t.desc,posts)}; });
  return kwResults;
}

// Decimal input for check fields (supports comma + dot)
function DecInput({ value, onCommit, placeholder, style }) {
  var [local, setLocal] = useState(value !== null && value !== undefined ? String(value) : "");
  var inputRef = useRef(null);
  useEffect(function(){
    if (inputRef.current && inputRef.current === document.activeElement) return;
    if (value !== null && value !== undefined && value !== "") {
      var n = parseFloat(value);
      setLocal(!isNaN(n) && n % 1 !== 0 ? n.toFixed(2).replace(".",",") : String(value));
    } else { setLocal(""); }
  }, [value]);
  return (
    <input
      ref={inputRef}
      type="text" inputMode="decimal"
      value={local}
      onChange={function(e){ setLocal(e.target.value.replace(/[^0-9.,]/g,"")); }}
      onBlur={function(e){
        e.target.style.borderColor = "var(--border2)";
        if (local === "") { onCommit(null); return; }
        var n = parseFloat(local.replace(",","."));
        if (!isNaN(n)) {
          onCommit(n);
          setLocal(n % 1 === 0 ? String(n) : n.toFixed(2).replace(".",","));
        }
      }}
      onFocus={function(e){ e.target.style.borderColor = "var(--dirk)"; }}
      placeholder={placeholder}
      style={style}
    />
  );
}

// CSS string - NO template literals, use regular string
var CSS_STR = [
  "@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Fraunces:ital,wght@0,300;0,600;1,300&display=swap');",
  "*{box-sizing:border-box;margin:0;padding:0;}",
  "body{background:var(--bg);color:var(--text);}",
  ":root{",
  "--bg:#f8f7f4;--surface:#fff;--surface2:#f4f3f0;",
  "--border:#e8e6e0;--border2:#d4d0c8;",
  "--text:#1a1814;--text2:#6b6860;--text3:#a8a49c;",
  "--dirk:#2563eb;--dirk-l:#eff6ff;--dirk-b:#bfdbfe;",
  "--shelley:#db2777;--shelley-l:#fdf2f8;--shelley-b:#fbcfe8;",
  "--green:#16a34a;--green-l:#f0fdf4;--green-b:#bbf7d0;",
  "--red:#dc2626;--red-l:#fef2f2;--red-b:#fecaca;",
  "--orange:#ea580c;--orange-l:#fff7ed;",
  "--violet:#7c3aed;--violet-l:#ede9fe;--violet-b:#c4b5fd;",
  "--amber:#92400e;--amber-l:#fffbeb;--amber-b:#fde68a;",
  "--indigo:#6366f1;--gold:#f59e0b;",
  "--shadow:0 1px 3px rgba(0,0,0,.07),0 1px 2px rgba(0,0,0,.04);",
  "--shadow-md:0 4px 12px rgba(0,0,0,.08),0 2px 4px rgba(0,0,0,.05);",
  "--radius:12px;--radius-sm:8px;color-scheme:light;",
  "}",
  "@media(prefers-color-scheme:dark){:root:not([data-theme='light']){",
  "--bg:#1a1917;--surface:#242320;--surface2:#2e2d29;",
  "--border:#3c3b36;--border2:#514f48;",
  "--text:#f0ede8;--text2:#9e9890;--text3:#68645c;",
  "--dirk:#60a5fa;--dirk-l:#172554;--dirk-b:#1e3a8a;",
  "--shelley:#f472b6;--shelley-l:#3b0a26;--shelley-b:#831843;",
  "--green:#22c55e;--green-l:#052e16;--green-b:#166534;",
  "--red:#f87171;--red-l:#450a0a;--red-b:#991b1b;",
  "--orange:#fb923c;--orange-l:#431407;",
  "--violet:#a78bfa;--violet-l:#2e1065;--violet-b:#4c1d95;",
  "--amber:#fcd34d;--amber-l:#3d2000;--amber-b:#78350f;",
  "--indigo:#818cf8;--gold:#fbbf24;",
  "--shadow:0 1px 3px rgba(0,0,0,.3),0 1px 2px rgba(0,0,0,.2);",
  "--shadow-md:0 4px 12px rgba(0,0,0,.4),0 2px 4px rgba(0,0,0,.2);",
  "color-scheme:dark;",
  "}}",
  ":root[data-theme='dark']{",
  "--bg:#1a1917;--surface:#242320;--surface2:#2e2d29;",
  "--border:#3c3b36;--border2:#514f48;",
  "--text:#f0ede8;--text2:#9e9890;--text3:#68645c;",
  "--dirk:#60a5fa;--dirk-l:#172554;--dirk-b:#1e3a8a;",
  "--shelley:#f472b6;--shelley-l:#3b0a26;--shelley-b:#831843;",
  "--green:#22c55e;--green-l:#052e16;--green-b:#166534;",
  "--red:#f87171;--red-l:#450a0a;--red-b:#991b1b;",
  "--orange:#fb923c;--orange-l:#431407;",
  "--violet:#a78bfa;--violet-l:#2e1065;--violet-b:#4c1d95;",
  "--amber:#fcd34d;--amber-l:#3d2000;--amber-b:#78350f;",
  "--indigo:#818cf8;--gold:#fbbf24;",
  "--shadow:0 1px 3px rgba(0,0,0,.3),0 1px 2px rgba(0,0,0,.2);",
  "--shadow-md:0 4px 12px rgba(0,0,0,.4),0 2px 4px rgba(0,0,0,.2);",
  "color-scheme:dark;",
  "}",
  "input,select,button{font-family:'DM Sans',sans-serif;}",
  "input:focus,select:focus{outline:2px solid var(--dirk);outline-offset:1px;}",
  ".fade-in{animation:fadeIn .25s ease;}",
  "@keyframes fadeIn{from{opacity:0;transform:translateY(4px);}to{opacity:1;transform:none;}}",
  ".tab-btn{background:none;border:none;cursor:pointer;padding:.6rem 1rem;font-size:.85rem;font-weight:500;color:var(--text3);border-bottom:2px solid transparent;transition:all .15s;white-space:nowrap;}",
  ".tab-btn:hover{color:var(--text2);}",
  ".tab-btn.active{color:var(--text);border-bottom-color:var(--text);}",
  ".row-hover:hover{background:var(--surface2);border-radius:6px;}",
  ".row-hover:active{background:var(--surface2);border-radius:6px;}",
  "input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;}",
  ".pill{display:inline-flex;align-items:center;padding:.15rem .5rem;border-radius:999px;font-size:.7rem;font-weight:600;}",
  ".badge{display:inline-flex;align-items:center;padding:.1rem .45rem;border-radius:4px;font-size:.68rem;font-weight:600;}",
  ".kpi-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:.5rem;}",
  ".two-col{display:grid;grid-template-columns:1fr 1fr;gap:1rem;}",
  ".check-row{display:grid;grid-template-columns:1fr 80px 88px 72px;gap:0 .4rem;align-items:center;}",
  ".check-head{display:grid;grid-template-columns:1fr 80px 88px 72px;gap:0 .4rem;}",
  ".post-row{display:grid;grid-template-columns:1fr 88px 40px;gap:.5rem;align-items:center;}",
  ".spaar-row{display:grid;grid-template-columns:1fr 68px 80px 36px;gap:.5rem;align-items:center;}",
  "@media(max-width:640px){",
  "  .kpi-grid{grid-template-columns:repeat(2,1fr);}",
  "  .kpi-5{grid-column:1/-1;}",
  "  .two-col{grid-template-columns:1fr;}",
  "  .check-row{grid-template-columns:1fr 76px 82px;}",
  "  .check-head{grid-template-columns:1fr 76px 82px;}",
  "  .diff-col{display:none;}",
  "  .post-row{grid-template-columns:1fr 80px 40px;}",
  "  .spaar-row{grid-template-columns:1fr 56px 72px 32px;}",
  "  .tab-btn{padding:.55rem .7rem;font-size:.78rem;}",
  "  .header-inner{flex-direction:column;align-items:flex-start;gap:.5rem;}",
  "  .card-pad{padding:.9rem;}",
  "}",
].join("\n");

// Components
function Card({ children, style }) {
  var s = Object.assign({ background:"var(--surface)", borderRadius:"var(--radius)", border:"1px solid var(--border)", boxShadow:"var(--shadow)", padding:"1.25rem", marginBottom:"1rem" }, style||{});
  return <div style={s}>{children}</div>;
}
function Sec({ children }) {
  return <div style={{ fontSize:".65rem", fontWeight:600, letterSpacing:".1em", color:"var(--text3)", textTransform:"uppercase", marginBottom:".85rem" }}>{children}</div>;
}
function DiffBadge({ planned, actual, invert }) {
  if (actual === null || actual === undefined) {
    return <span style={{ color:"var(--text3)", fontSize:".8rem" }}>-</span>;
  }
  var d = actual - planned;
  if (Math.abs(d) < 0.01) return <span style={{ color:"var(--text3)", fontSize:".8rem" }}>ok</span>;
  var bad = invert ? d < 0 : d > 0;
  return (
    <span className="badge" style={{ color: bad ? "var(--red)" : "var(--green)", background: bad ? "var(--red-l)" : "var(--green-l)", border: "1px solid " + (bad ? "var(--red-b)" : "var(--green-b)") }}>
      {_privacy.mode ? "•••" : (d > 0 ? "+" : "-")+fmt(Math.abs(d))}
    </span>
  );
}
function Bar({ value, max, color, height }) {
  var pct = max > 0 ? Math.min(value / max, 1) : 0;
  return (
    <div style={{ background:"var(--surface2)", borderRadius:999, height:height||6, overflow:"hidden" }}>
      <div style={{ width:(pct*100)+"%", height:"100%", background:color||"var(--dirk)", borderRadius:999, transition:"width .4s ease" }}/>
    </div>
  );
}
function NumInput({ value, onChange, placeholder, accentColor }) {
  var [local, setLocal] = useState(value !== null && value !== undefined ? String(value) : "");
  var inputRef = useRef(null);
  useEffect(function(){
    if (inputRef.current && inputRef.current === document.activeElement) return;
    if (value !== null && value !== undefined && value !== "") {
      var n = parseFloat(value);
      setLocal(!isNaN(n) && n % 1 !== 0 ? n.toFixed(2).replace(".",",") : String(value));
    } else { setLocal(""); }
  }, [value]);
  return (
    <div style={{ position:"relative", display:"flex", alignItems:"center" }}>
      <span style={{ position:"absolute", left:8, color:"var(--text3)", fontSize:".82rem", pointerEvents:"none" }}>€</span>
      <input
        ref={inputRef}
        type="text" inputMode="decimal"
        value={local}
        onChange={function(e){
          var v = e.target.value.replace(/[^0-9.,]/g,"");
          setLocal(v);
        }}
        onBlur={function(e){
          e.target.style.borderColor = "var(--border2)";
          if (local === "") { onChange(null); return; }
          var v = local.replace(",",".");
          var n = parseFloat(v);
          if (!isNaN(n)) {
            onChange(n);
            setLocal(n % 1 === 0 ? String(n) : n.toFixed(2).replace(".",","));
          }
        }}
        placeholder={placeholder}
        style={{ width:96, paddingLeft:20, paddingRight:6, paddingTop:5, paddingBottom:5, border:"1px solid var(--border2)", borderRadius:"var(--radius-sm)", fontSize:".84rem", color:"var(--text)", background:"var(--surface)", textAlign:"right", outline:"none" }}
        onFocus={function(e){ e.target.style.borderColor = accentColor || "var(--dirk)"; }}
      />
    </div>
  );
}
function AvailBar({ user, available, allocated }) {
  var rem = available - allocated;
  var col = rem < 0 ? "var(--red)" : rem < 100 ? "var(--orange)" : user.color;
  var bg  = rem < 0 ? "var(--red-l)" : rem < 100 ? "var(--orange-l)" : user.light;
  return (
    <div style={{ background:bg, border:"1px solid "+user.border, borderRadius:"var(--radius)", padding:"1rem 1.1rem" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".6rem" }}>
        <div style={{ display:"flex", alignItems:"center", gap:".5rem" }}>
          <div style={{ width:8, height:8, borderRadius:"50%", background:user.color }}/>
          <span style={{ fontWeight:600, fontSize:".88rem" }}>{user.name}</span>
        </div>
        <span style={{ fontSize:".78rem", color:"var(--text2)" }}>Beschikbaar: <strong style={{ color:"var(--text)" }}>{fmt(available)}</strong></span>
      </div>
      <Bar value={allocated} max={available} color={col} height={5}/>
      <div style={{ display:"flex", justifyContent:"space-between", marginTop:".5rem", fontSize:".78rem" }}>
        <span style={{ color:"var(--text2)" }}>Verdeeld: {fmt(allocated)}</span>
        <span style={{ color:col, fontWeight:600 }}>Nog over: {fmt(rem)}</span>
      </div>
    </div>
  );
}
function BarChart({ data }) {
  var max = Math.max.apply(null, data.map(function(d){ return Math.max(d.value, d.planned||0); }).concat([1000]));
  return (
    <div style={{ display:"flex", gap:4, alignItems:"flex-end", height:145 }}>
      {data.map(function(d) {
        var hAct  = max > 0 ? Math.max((d.value / max) * 100, d.value > 0 ? 2 : 0) : 0;
        var hPlan = max > 0 ? Math.max(((d.planned||0) / max) * 100, (d.planned||0) > 0 ? 2 : 0) : 0;
        var col   = d.current ? "var(--dirk)" : d.value >= (d.planned||0) ? "var(--green)" : "var(--border2)";
        var bdr   = d.current ? "0 0 0 2px var(--dirk-b)" : "none";
        return (
          <div key={d.label} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
            {d.value > 0 && <span style={{ fontSize:".58rem", color:"var(--text3)", transform:"rotate(-30deg)", whiteSpace:"nowrap" }}>{fmt(d.value).replace("€","").replace("•••","•••")}</span>}
            <div style={{ width:"100%", height:100, position:"relative" }}>
              <div title="Gepland" style={{ position:"absolute", bottom:0, left:0, right:0, height:hPlan+"%", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:"3px 3px 0 0", transition:"height .4s ease", boxSizing:"border-box" }}/>
              <div title="Gelukt" style={{ position:"absolute", bottom:0, left:0, right:0, height:hAct+"%", background:col, borderRadius:"3px 3px 0 0", boxShadow:bdr, transition:"height .4s ease", opacity:.85 }}/>
            </div>
            <span style={{ fontSize:".65rem", color: d.current ? "var(--dirk)" : "var(--text3)", fontWeight: d.current ? 600 : 400 }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}
function GroupBarChart({ data, color }) {
  var max = Math.max.apply(null, data.map(function(d){ return Math.max(d.value||0, d.planned||0); }).concat([100]));
  return (
    <div style={{ display:"flex", gap:3, alignItems:"flex-end", height:70 }}>
      {data.map(function(d) {
        var hAct  = max > 0 ? Math.max(((d.value||0) / max) * 100, (d.value||0) > 0 ? 2 : 0) : 0;
        var hPlan = max > 0 ? Math.max(((d.planned||0) / max) * 100, (d.planned||0) > 0 ? 2 : 0) : 0;
        var isOver = d.value > 0 && d.value > (d.planned||0);
        var col = d.current ? color : (isOver ? "var(--red)" : (d.value > 0 ? "var(--green)" : "transparent"));
        return (
          <div key={d.label} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:2 }}>
            <div style={{ width:"100%", height:60, position:"relative" }}>
              <div title="Gepland" style={{ position:"absolute", bottom:0, left:0, right:0, height:hPlan+"%", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:"2px 2px 0 0", boxSizing:"border-box" }}/>
              {d.value > 0 && <div title="Werkelijk" style={{ position:"absolute", bottom:0, left:0, right:0, height:hAct+"%", background:col, borderRadius:"2px 2px 0 0", opacity:.85 }}/>}
            </div>
            <span style={{ fontSize:".58rem", color: d.current ? color : "var(--text3)", fontWeight: d.current ? 600 : 400 }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

// Main app
export default function App() {
  var now = new Date();
  var effectiveMonth = now.getDate() >= 25 ? Math.min(now.getMonth() + 1, 11) : now.getMonth();
  var [month, setMonth]   = useState(effectiveMonth);
  var [year,  setYear]    = useState(now.getFullYear());
  var [tab,   setTab]     = useState("plan");
  var [notif, setNotif]   = useState("");
  var [privacyMode, setPrivacyMode] = useState(false);
  var [darkMode,    setDarkMode]    = useState(function(){ try { return localStorage.getItem("theme") === "dark"; } catch(e){ return false; } });
  var [syncModal, setSyncModal]     = useState(false);
  var [syncInput, setSyncInput]     = useState("");
  var [syncing, setSyncing]   = useState(false);
  var [lastSync, setLastSync] = useState(null);
  var [data, setDataRaw]      = useState(DEFAULT_DATA);
  var [loaded, setLoaded]     = useState(false);
  var [memory, setMemory]     = useState({});  // learned desc->postId mappings
  var [reviewPopup, setReviewPopup] = useState(null);
  var [reviewChecked, setReviewChecked] = useState({});
  var [expandedPosts, setExpandedPosts] = useState({});
  var [dragPostId,    setDragPostId]    = useState(null);
  var [dragOverId,    setDragOverId]    = useState(null);
  var [dragSpaarId,   setDragSpaarId]   = useState(null);
  var [dragSpaarOver, setDragSpaarOver] = useState(null);
  var isPullDataRef = useRef(false);
  var lastLocalEditRef = useRef(0);

  useEffect(function() {
    Promise.all([loadShared(DEFAULT_DATA), loadMemory()]).then(function(results) {
      var raw = results[0];
      var repaired = repairSpaarData(raw);
      isPullDataRef.current = true; // voorkom dat initial load 800ms later terugschrijft
      setDataRaw(repaired);
      setMemory(results[1]);
      setLoaded(true);
      if (repaired !== raw) saveShared(repaired); // eenmalig gecorrigeerde data terugschrijven
      // Start op eerste niet-afgesloten maand (over jaargrenzen heen)
      var y = now.getFullYear();
      var closedMs = Object.keys(repaired.months || {})
        .filter(function(k){ return k.startsWith(y+"-") && repaired.months[k] && repaired.months[k].closed; })
        .map(function(k){ return parseInt(k.split("-")[1]); });
      if (closedMs.length > 0) {
        var maxClosed = Math.max.apply(null, closedMs);
        if (maxClosed === 11) { setYear(y + 1); setMonth(0); }
        else { setMonth(maxClosed + 1); }
      }
    });
  }, []);

  useEffect(function() {
    if (!loaded) return;
    if (isPullDataRef.current) { isPullDataRef.current = false; return; }
    setSyncing(true);
    var t = setTimeout(async function() { await saveShared(data); setSyncing(false); setLastSync(new Date()); }, 800);
    return function(){ clearTimeout(t); };
  }, [data, loaded]);

  useEffect(function() {
    if (!loaded) return;
    async function pull() {
      if (Date.now() - lastLocalEditRef.current < 2000) return;
      var r = await loadShared(null);
      // Dubbele check: als gebruiker tijdens de async fetch heeft geëditeerd, pull weggooien
      if (!r || Date.now() - lastLocalEditRef.current < 2000) return;
      isPullDataRef.current = true;
      setDataRaw(r);
      setLastSync(new Date());
    }
    var iv = setInterval(pull, 30000);
    // Alleen pullen wanneer pagina weer zichtbaar wordt, niet bij verbergen
    function onVisible() { if (!document.hidden) pull(); }
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', pull);
    return function(){ clearInterval(iv); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', pull); };
  }, [loaded]);

  useEffect(function() { _privacy.mode = privacyMode; }, [privacyMode]);
  useEffect(function() {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    try { localStorage.setItem("theme", darkMode ? "dark" : "light"); } catch(e){}
  }, [darkMode]);

  async function manualSync() {
    setSyncing(true);
    var r = await loadShared(null);
    if (r) {
      isPullDataRef.current = true;
      setDataRaw(r);
    } else {
      // Supabase is empty — push local data up so other devices can sync
      await saveShared(data);
      notify("Lokale data geüpload naar cloud");
    }
    setSyncing(false);
    setLastSync(new Date());
  }

  async function applySyncCode(code) {
    var clean = code.trim();
    if (!clean) return;
    setSyncCodeLS(clean);
    setSyncing(true);
    var r = await loadShared(DEFAULT_DATA);
    var rep = repairSpaarData(r);
    isPullDataRef.current = true;
    setDataRaw(rep);
    var mem = await loadMemory();
    setMemory(mem || {});
    setSyncing(false);
    setLastSync(new Date());
    setSyncModal(false);
    setSyncInput("");
    notify("Gekoppeld");
  }

  async function forcePush() {
    setSyncing(true);
    await saveShared(data);
    setSyncing(false);
    setLastSync(new Date());
    notify("Data gepushed naar cloud ✓");
  }


  function setData(fn) { lastLocalEditRef.current = Date.now(); setDataRaw(function(d){ return typeof fn === "function" ? fn(d) : fn; }); }
  function notify(msg) { setNotif(msg); setTimeout(function(){ setNotif(""); }, 2500); }
  function isMonthClosed(y, m) {
    var idx = y * 12 + m;
    var effectiveIdx = now.getFullYear() * 12 + effectiveMonth;
    var md = data.months[y + "-" + m];
    return idx < effectiveIdx || !!(md && md.closed);
  }

  var mk = year + "-" + month;

  // Month data
  var monthData = useMemo(function() {
    if (data.months[mk]) return data.months[mk];
    var prevMk = month === 0 ? (year-1)+"-11" : year+"-"+(month-1);
    var prev = data.months[prevMk];
    return {
      posts:   prev ? prev.posts.map(function(p){ return Object.assign({},p); }) : DEFAULT_POSTS.map(function(p){ return Object.assign({},p); }),
      actuals: {}
    };
  }, [mk, data.months]);

  var posts      = monthData.posts      || [];
  var actuals    = monthData.actuals    || {};
  var txByPost   = monthData.txByPost   || {};

  function saveMonthData(md) {
    setData(function(d) {
      var m = Object.assign({}, d.months);
      m[mk] = md;
      return Object.assign({}, d, {months:m});
    });
  }
  function closeCurrentMonth() {
    saveMonthData(Object.assign({}, monthData, { closed: true }));
    var diffs = posts.filter(function(p) {
      var a = actuals[p.id];
      return (a !== null && a !== undefined) && Math.abs(a - (p.planned || 0)) >= 10;
    }).map(function(p) {
      var a = actuals[p.id];
      return { id:p.id, label:p.label, planned:p.planned||0, actual:a, diff:a-(p.planned||0) };
    }).sort(function(a,b){ return Math.abs(b.diff)-Math.abs(a.diff); });
    notify("Maand afgesloten");
    if (month === 11) { setYear(function(y){ return y + 1; }); setMonth(0); }
    else { setMonth(function(m){ return m + 1; }); }
    if (diffs.length > 0) {
      var initChecked = {};
      diffs.forEach(function(d){ initChecked[d.id] = true; });
      setReviewChecked(initChecked);
      setReviewPopup({ month: MONTHS[month], year: year, monthIdx: month, diffs: diffs });
    }
  }
  function setPosts(fn) {
    saveMonthData(Object.assign({}, monthData, { posts: typeof fn === "function" ? fn(posts) : fn }));
  }
  function setActual(pid, val) {
    var num = parseFloat(String(val||"").replace(",","."));
    var a = Object.assign({}, actuals);
    a[pid] = isNaN(num) ? null : num;
    saveMonthData(Object.assign({}, monthData, { actuals:a }));
  }
  function updatePost(id, field, val) {
    setPosts(function(ps){ return ps.map(function(p){ return p.id === id ? Object.assign({},p,{ [field]: field==="planned" ? (parseFloat(String(val).replace(",","."))||0) : val }) : p; }); });
  }
  function deletePost(id) { setPosts(function(ps){ return ps.filter(function(p){ return p.id !== id; }); }); }
  function addPost(gid)   { setPosts(function(ps){ return [...ps, { id:newId(), group:gid, label:"Nieuwe post", planned:0 }]; }); }
  function handleDragStart(e, id) { setDragPostId(id); e.dataTransfer.effectAllowed = "move"; }
  function handleDragOver(e, id)  { e.preventDefault(); setDragOverId(id); }
  function handleDragEnd()        { setDragPostId(null); setDragOverId(null); }
  function handleSpaarDragStart(e, id) { setDragSpaarId(id); e.dataTransfer.effectAllowed = "move"; }
  function handleSpaarDragOver(e, id)  { e.preventDefault(); setDragSpaarOver(id); }
  function handleSpaarDragEnd()        { setDragSpaarId(null); setDragSpaarOver(null); }
  function handleSpaarDrop(e, targetId) {
    e.preventDefault();
    if (!dragSpaarId || dragSpaarId === targetId) { setDragSpaarId(null); setDragSpaarOver(null); return; }
    var from = spaarMonth.findIndex(function(p){ return p.id === dragSpaarId; });
    var to   = spaarMonth.findIndex(function(p){ return p.id === targetId; });
    if (from < 0 || to < 0) { setDragSpaarId(null); setDragSpaarOver(null); return; }
    var next = spaarMonth.slice();
    next.splice(from, 1);
    next.splice(to, 0, spaarMonth[from]);
    saveSpaar(next);
    setDragSpaarId(null); setDragSpaarOver(null);
  }
  function handleDrop(e, targetId) {
    e.preventDefault();
    if (!dragPostId || dragPostId === targetId) { setDragPostId(null); setDragOverId(null); return; }
    setPosts(function(ps) {
      var from = ps.findIndex(function(p){ return p.id === dragPostId; });
      var to   = ps.findIndex(function(p){ return p.id === targetId; });
      if (from < 0 || to < 0) return ps;
      var next = ps.slice();
      next.splice(from, 1);
      next.splice(to, 0, ps[from]);
      return next;
    });
    setDragPostId(null); setDragOverId(null);
  }

  // Spaar
  var spaarMonth = useMemo(function() {
    var raw;
    if (data.spaar[mk]) {
      raw = data.spaar[mk];
    } else {
      var prevMk = month === 0 ? (year-1)+"-11" : year+"-"+(month-1);
      var prev = data.spaar[prevMk];
      raw = prev
        ? prev.map(function(p){ return Object.assign({},p,{actual:null}); })
        : DEFAULT_SPAAR.map(function(p){ return Object.assign({},p,{actual:null}); });
    }
    var repaired = raw.map(function(p) {
      if (p.label != null && p.owner != null && p.type != null) return p;
      var def = DEFAULT_SPAAR.find(function(d){ return d.id === p.id; });
      return Object.assign({}, p, {
        label: p.label != null ? p.label : (def ? def.label : "Potje"),
        owner: p.owner != null ? p.owner : (def ? def.owner : "dirk"),
        type:  p.type  != null ? p.type  : (def ? def.type  : "sparen"),
      });
    });
    if (!repaired.find(function(p){ return p.type === "kinderopvang"; })) {
      var kdv = DEFAULT_SPAAR.find(function(d){ return d.type === "kinderopvang"; });
      if (kdv) repaired = repaired.concat([Object.assign({}, kdv, { actual: null })]);
    }
    return repaired;
  }, [mk, data.spaar]);

  function saveSpaar(arr) {
    setData(function(d) {
      var s = Object.assign({}, d.spaar);
      s[mk] = arr;
      return Object.assign({}, d, {spaar:s});
    });
  }
  function updateSpaar(id, field, val) {
    var stored;
    if (field === "planned" || field === "actual") {
      var num = parseFloat(String(val||"").replace(",","."));
      stored = isNaN(num) ? (field === "planned" ? 0 : null) : num;
    } else {
      stored = val;
    }
    saveSpaar(spaarMonth.map(function(p){ return p.id===id ? Object.assign({},p,{ [field]: stored }) : p; }));
  }

  function addExtraInk() {
    setData(function(d) {
      var extra = [...(d.inkomen.extra||[]), {id:newId(), label:"Extra inkomsten", planned:0}];
      return Object.assign({},d,{inkomen:Object.assign({},d.inkomen,{extra:extra})});
    });
  }
  function updateExtraInk(id, field, val) {
    var stored = field === "planned" ? (parseFloat(String(val||"").replace(",",".")) || 0) : val;
    setData(function(d) {
      var extra = (d.inkomen.extra||[]).map(function(e){ return e.id===id ? Object.assign({},e,{[field]:stored}) : e; });
      return Object.assign({},d,{inkomen:Object.assign({},d.inkomen,{extra:extra})});
    });
  }
  function deleteExtraInk(id) {
    setData(function(d) {
      var extra = (d.inkomen.extra||[]).filter(function(e){ return e.id!==id; });
      return Object.assign({},d,{inkomen:Object.assign({},d.inkomen,{extra:extra})});
    });
  }

  // Computed
  var extraItems = data.inkomen.extra || [];
  var extraInk   = extraItems.reduce(function(s,e){ return s+(e.planned||0); }, 0);
  var salariesTot = data.inkomen.dirk + data.inkomen.shelley;
  var ratioD = salariesTot > 0 ? data.inkomen.dirk / salariesTot : 0.5;
  var ratioS = 1 - ratioD;
  var totInk = salariesTot + extraInk;

  var groupTotals = useMemo(function() {
    var map = {};
    (data.groups||DEFAULT_GROUPS).forEach(function(g){ map[g.id] = { planned:0, actual:0 }; });
    posts.forEach(function(p) {
      if (!map[p.group]) return;
      map[p.group].planned += p.planned||0;
      var a = actuals[p.id];
      map[p.group].actual += (a !== null && a !== undefined) ? a : (p.planned||0);
    });
    return map;
  }, [posts, actuals, data.groups]);

  var sV = (groupTotals["samen_vast"] && groupTotals["samen_vast"].planned) || 0;
  var sR = (groupTotals["samen_var"]  && groupTotals["samen_var"].planned)  || 0;
  var availD = data.inkomen.dirk    + extraInk*ratioD - sV*ratioD - sR*ratioD - ((groupTotals["dirk"]    && groupTotals["dirk"].planned)    || 0);
  var availS = data.inkomen.shelley + extraInk*ratioS - sV*ratioS - sR*ratioS - ((groupTotals["shelley"] && groupTotals["shelley"].planned) || 0);
  var allocD = spaarMonth.filter(function(p){ return p.owner==="dirk"; }).reduce(function(s,p){ return s+(p.planned||0); }, 0);
  var allocS = spaarMonth.filter(function(p){ return p.owner==="shelley"; }).reduce(function(s,p){ return s+(p.planned||0); }, 0);
  var totSpaar     = spaarMonth.filter(function(p){ return p.type !== "eigen"; }).reduce(function(s,p){ return s+(p.planned||0); }, 0);
  // totSpaarOnly = only regular savings (not beleggen, not eigen spaarrekening, not kinderopvang) — used for maandcheck "Sparen" row
  var totSpaarOnly = spaarMonth.filter(function(p){ return p.type === "sparen"; }).reduce(function(s,p){ return s+(p.planned||0); }, 0);
  var totBeleg     = spaarMonth.filter(function(p){ return p.type === "beleggen"; }).reduce(function(s,p){ return s+(p.planned||0); }, 0);
  var kinderopvangPost = spaarMonth.find(function(p){ return p.type === "kinderopvang"; });
  var kinderopvangPlan = kinderopvangPost ? (kinderopvangPost.planned || 0) : 0;
  var prevMk2 = month === 0 ? (year-1)+"-11" : year+"-"+(month-1);
  var prevMonthSpaarEind = (data.months[prevMk2] && data.months[prevMk2].spaarEind != null) ? data.months[prevMk2].spaarEind : null;
  var effectiveSpaarBegin = monthData.spaarBegin != null ? monthData.spaarBegin : prevMonthSpaarEind;
  var werkelijkGespaard = (monthData.spaarEind != null && effectiveSpaarBegin != null) ? monthData.spaarEind - effectiveSpaarBegin : null;
  var totSpaarActOnly = werkelijkGespaard != null ? werkelijkGespaard : totSpaarOnly + kinderopvangPlan;
  var totBelegAct = monthData.belegActueel != null
    ? monthData.belegActueel
    : spaarMonth.filter(function(p){ return p.type === "beleggen"; }).reduce(function(s,p){ return s + (p.actual !== null && p.actual !== undefined ? p.actual : (p.planned||0)); }, 0);
  var kinderopvangAct = monthData.kinderopvangActueel != null ? monthData.kinderopvangActueel : null;
  var totSpaarAct = totSpaarActOnly + totBelegAct;

  var chartData = useMemo(function() {
    return MONTHS_S.map(function(label, i) {
      var key = year+"-"+i;
      var md  = data.months[key];
      var sp  = data.spaar[key];
      var planned = sp ? sp.reduce(function(s,p){ return s + (p.planned||0); }, 0) : 0;
      var value;
      if (md && (md.spaarEind != null || md.belegActueel != null)) {
        var prevChartKey = i === 0 ? (year-1)+"-11" : year+"-"+(i-1);
        var prevChartMd = data.months[prevChartKey];
        var chartBegin = md.spaarBegin != null ? md.spaarBegin : (prevChartMd && prevChartMd.spaarEind != null ? prevChartMd.spaarEind : null);
        var spVal = (md.spaarEind != null && chartBegin != null) ? md.spaarEind - chartBegin : 0;
        var beVal = md.belegActueel != null ? md.belegActueel : 0;
        value = spVal + beVal;
      } else {
        value = sp ? sp.reduce(function(s,p){ return s + (p.actual !== null && p.actual !== undefined ? p.actual : (i < month ? p.planned||0 : 0)); }, 0) : 0;
      }
      return { label:label, value:value, planned:planned, current: i===month };
    });
  }, [data.spaar, data.months, year, month]);

  var GROUP_COLORS = useMemo(function() {
    var map = {};
    (data.groups||DEFAULT_GROUPS).forEach(function(g) {
      var c = g.id === "samen_vast" ? "var(--indigo)" : g.id === "samen_var" ? "var(--gold)" : g.id === "dirk" ? "var(--dirk)" : "var(--shelley)";
      map[g.id] = c;
    });
    return map;
  }, [data.groups]);

  var yearlyGroupData = useMemo(function() {
    var grps = data.groups || DEFAULT_GROUPS;
    var months = MONTHS_S.map(function(label, i) {
      var key = year + "-" + i;
      var md = data.months[key];
      var row = { label: label, current: i === month, groups: {} };
      grps.forEach(function(g) { row.groups[g.id] = { planned:0, actual:0, hasActual:false }; });
      if (md) {
        var ps = md.posts || [];
        var acts = md.actuals || {};
        ps.forEach(function(p) {
          if (!row.groups[p.group]) return;
          row.groups[p.group].planned += p.planned || 0;
          var a = acts[p.id];
          if (a !== null && a !== undefined) {
            row.groups[p.group].actual += a;
            row.groups[p.group].hasActual = true;
          }
        });
      }
      return row;
    });
    return { groups: grps, months: months };
  }, [data.months, data.groups, year, month]);

  var patternData = useMemo(function() {
    var grps = data.groups || DEFAULT_GROUPS;
    var grpLabel = {};
    grps.forEach(function(g){ grpLabel[g.id] = g.label; });
    var postMap = {};
    for (var m = 0; m < 12; m++) {
      var key = year + "-" + m;
      var md = data.months[key];
      if (!md || !md.closed) continue;
      var ps = md.posts || [];
      var acts = md.actuals || {};
      ps.forEach(function(p) {
        var a = acts[p.id];
        if (a === null || a === undefined) return;
        if (!postMap[p.id]) postMap[p.id] = { label:p.label, group:p.group, groupLabel:grpLabel[p.group]||p.group, overCount:0, totalClosed:0, diffs:[] };
        postMap[p.id].totalClosed++;
        var diff = a - (p.planned || 0);
        if (diff > Math.max(10, (p.planned||0)*0.1)) {
          postMap[p.id].overCount++;
          postMap[p.id].diffs.push(diff);
        }
      });
    }
    return Object.values(postMap)
      .filter(function(p){ return p.overCount >= 2; })
      .map(function(p) {
        var avgOver = p.diffs.reduce(function(s,d){ return s+d; },0) / p.diffs.length;
        return Object.assign({}, p, { avgOver: avgOver });
      })
      .sort(function(a,b){ return b.avgOver - a.avgOver; });
  }, [data.months, data.groups, year]);

  // Import state
  var [importRows,  setImportRows]  = useState([]);
  var [triageRows,  setTriageRows]  = useState([]);
  var [importStep,  setImportStep]  = useState("idle");
  var [importAcct,  setImportAcct]  = useState("samen");
  var [csvError,    setCsvError]    = useState("");
  var [aiMsg,       setAiMsg]       = useState("");
  var [openTxPost,  setOpenTxPost]  = useState(null);
  var [clearConfirm,setClearConfirm]= useState(false);
  var [rulesOpen,   setRulesOpen]   = useState(false);
  var [rulesDraft,  setRulesDraft]  = useState(null);
  var [rulesErr,    setRulesErr]    = useState("");
  var fileRef = useRef();

  var acctPosts = importAcct === "samen"
    ? posts.filter(function(p){ return p.group === "samen_vast" || p.group === "samen_var"; })
    : posts.filter(function(p){ return p.group === importAcct; });

  var importSummary = useMemo(function() {
    var map = {};
    importRows.filter(function(r){ return r.include !== false && r.assignedId !== "__onbekend__"; }).forEach(function(r) {
      map[r.assignedId] = (map[r.assignedId]||0) + r.amount;
    });
    return map;
  }, [importRows]);

  async function runAI(toCateg) {
    setImportStep("ai_processing");
    setAiMsg(toCateg.length + " transacties herkennen...");
    var fromMemory = 0;
    var unrecognized = [];

    var result = toCateg.map(function(r) {
      // 1. IBAN memory lookup
      var ibanKey = r.iban ? "iban:" + r.iban : null;
      if (ibanKey && memory[ibanKey] && posts.find(function(p){ return p.id === memory[ibanKey]; })) {
        fromMemory++;
        return Object.assign({}, r, { include:true, assignedId:memory[ibanKey], _fromMemory:true });
      }
      // 2. New desc key (uppercase, strip all digits)
      var k = memKey(r.desc);
      if (memory[k] && posts.find(function(p){ return p.id === memory[k]; })) {
        fromMemory++;
        return Object.assign({}, r, { include:true, assignedId:memory[k], _fromMemory:true });
      }
      // 3. Legacy desc key (lowercase, strip long numbers) for backward compat
      var kLeg = memKeyLegacy(r.desc);
      if (kLeg !== k && memory[kLeg] && posts.find(function(p){ return p.id === memory[kLeg]; })) {
        fromMemory++;
        return Object.assign({}, r, { include:true, assignedId:memory[kLeg], _fromMemory:true });
      }
      // 4. Keyword rules
      var kwResult = kwMatch(r.desc, acctPosts, data.rules);
      if (kwResult !== "__onbekend__") {
        return Object.assign({}, r, { include:true, assignedId:kwResult });
      }
      unrecognized.push(r);
      return Object.assign({}, r, { include:true, assignedId:"__onbekend__" });
    });

    // 5. Claude Haiku for unrecognized (optional)
    if (unrecognized.length > 0) {
      var haiku = await callHaiku(unrecognized, acctPosts);
      if (haiku) {
        haiku.forEach(function(a) {
          var idx = result.findIndex(function(r){ return r === unrecognized[a.index]; });
          if (idx !== -1 && acctPosts.find(function(p){ return p.id === a.post_id; })) {
            result[idx] = Object.assign({}, result[idx], { assignedId:a.post_id, _fromAI:true });
          }
        });
      }
    }

    setImportRows(function(prev){ return [...result, ...prev.filter(function(r){ return r._fromTriage || r._fromMemory; })]; });
    setImportStep("preview");
    setAiMsg(fromMemory > 0 ? fromMemory + " herkend uit geheugen" : "");
  }

  function handleFile(e) {
    var file = e.target.files[0]; if (!file) return;
    setCsvError(""); setImportStep("processing"); setAiMsg("CSV inlezen...");
    var reader = new FileReader();
    reader.onload = function(ev) {
      try {
        var text = ev.target.result;
        var all  = parseRabobank(text);
        if (!all.length) {
          setCsvError("Geen uitgaven gevonden in dit bestand. Controleer of het een Rabobank CSV is.");
          setImportStep("idle"); return;
        }
        var needsTriage = all.filter(function(r){ return TX_INFO[r.txClass] && TX_INFO[r.txClass].def === "vragen"; });
        var toCateg     = all.filter(function(r){ return TX_INFO[r.txClass] && TX_INFO[r.txClass].def === "categoriseren"; });

        var autoHandled = [];
        var stillNeedTriage = [];
        needsTriage.forEach(function(r) {
          var ibanKey = r.iban ? "iban:" + r.iban : null;
          var ibanMem = ibanKey ? memory[ibanKey] : null;
          var k = memKey(r.desc);
          var kLeg = memKeyLegacy(r.desc);
          var mem = ibanMem || memory[k] || (kLeg !== k ? memory[kLeg] : null);
          if (mem === "__skip__") {
            // silently skip
          } else if (mem && posts.find(function(p){ return p.id === mem; })) {
            autoHandled.push(Object.assign({}, r, { include:true, assignedId:mem, _fromMemory:true }));
          } else {
            stillNeedTriage.push(r);
          }
        });

        if (stillNeedTriage.length > 0) {
          setTriageRows(stillNeedTriage.map(function(r){ return Object.assign({},r,{triageDecision:"overslaan",assignedId:"__onbekend__"}); }));
          setImportRows([...toCateg.map(function(r){ return Object.assign({},r,{include:true,assignedId:"__onbekend__"}); }), ...autoHandled]);
          setImportStep("triage");
        } else {
          setImportRows(autoHandled);
          runAI(toCateg);
        }
      } catch(err) {
        console.error("handleFile error:", err);
        setCsvError("Kon bestand niet verwerken: " + err.message);
        setImportStep("idle");
      }
    };
    reader.onerror = function() {
      setCsvError("Kon bestand niet lezen.");
      setImportStep("idle");
    };
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  }

  function applyTriage() {
    var newMem = Object.assign({}, memory);
    var memChanged = false;
    triageRows.forEach(function(r) {
      var k = memKey(r.desc);
      var ibanKey = r.iban ? "iban:" + r.iban : null;
      if (!k) return;
      if (r.triageDecision === "overslaan") {
        if (newMem[k] !== "__skip__") { newMem[k] = "__skip__"; memChanged = true; }
        if (ibanKey && newMem[ibanKey] !== "__skip__") { newMem[ibanKey] = "__skip__"; memChanged = true; }
      } else if (r.triageDecision === "handmatig" && r.assignedId !== "__onbekend__") {
        if (newMem[k] !== r.assignedId) { newMem[k] = r.assignedId; memChanged = true; }
        if (ibanKey && newMem[ibanKey] !== r.assignedId) { newMem[ibanKey] = r.assignedId; memChanged = true; }
      }
    });
    if (memChanged) { setMemory(newMem); saveMemory(newMem); }

    var toCat  = triageRows.filter(function(r){ return r.triageDecision === "categoriseren"; });
    var manual = triageRows.filter(function(r){ return r.triageDecision === "handmatig" && r.assignedId !== "__onbekend__"; }).map(function(r){ return Object.assign({},r,{include:true,_fromTriage:true}); });
    var base   = [...importRows.filter(function(r){ return !r._fromTriage && !r._fromMemory; }), ...toCat];
    setImportRows([...base, ...manual]);
    if (base.length > 0) { runAI(base); }
    else { setImportStep("preview"); }
  }

  function applyImport() {
    // Batch all actuals in one update to avoid stale closure issues
    var newActuals = Object.assign({}, actuals);
    Object.entries(importSummary).forEach(function(pair) {
      var pid = pair[0], total = pair[1];
      if (pid === "__overige__") return;
      newActuals[pid] = (newActuals[pid]||0) + total;
    });
    var newTxByPost = Object.assign({}, monthData.txByPost || {});
    importRows.filter(function(r){ return r.include !== false && r.assignedId !== "__onbekend__" && r.assignedId !== "__overige__"; }).forEach(function(r) {
      if (!newTxByPost[r.assignedId]) newTxByPost[r.assignedId] = [];
      newTxByPost[r.assignedId] = newTxByPost[r.assignedId].concat([{ date:r.date, desc:r.desc, amount:r.amount }]);
    });
    saveMonthData(Object.assign({}, monthData, { actuals: newActuals, txByPost: newTxByPost }));

    // Learn from confirmed assignments (only non-unknown, non-overige, non-memory ones)
    var newMemory = Object.assign({}, memory);
    var learned = 0;
    importRows.filter(function(r){ return r.include !== false && r.assignedId !== "__onbekend__" && r.assignedId !== "__overige__"; }).forEach(function(r) {
      var k = memKey(r.desc);
      if (k && newMemory[k] !== r.assignedId) { newMemory[k] = r.assignedId; learned++; }
      var ibanKey = r.iban ? "iban:" + r.iban : null;
      if (ibanKey && newMemory[ibanKey] !== r.assignedId) { newMemory[ibanKey] = r.assignedId; learned++; }
    });
    if (learned > 0) {
      setMemory(newMemory);
      saveMemory(newMemory);
    }

    setImportStep("done");
    notify("Verwerkt! " + (learned > 0 ? learned + " patronen onthouden." : ""));
    setTimeout(function(){ setImportStep("idle"); setImportRows([]); setTriageRows([]); }, 2500);
  }

  function resetImport() { setImportStep("idle"); setImportRows([]); setTriageRows([]); setCsvError(""); }

  var groups = data.groups || DEFAULT_GROUPS;

  if (!loaded) {
    return <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", fontFamily:"sans-serif", color:"var(--text2)", background:"var(--bg)" }}>Laden...</div>;
  }

  // Shared style objects
  var inpBase = { background:"var(--surface)", border:"1px solid var(--border2)", borderRadius:"var(--radius-sm)", color:"var(--text)", padding:".3rem .55rem", fontSize:".82rem", outline:"none", fontFamily:"DM Sans,sans-serif" };
  var inpFull = Object.assign({}, inpBase, { width:"100%" });
  var inpRight = Object.assign({}, inpBase, { textAlign:"right", width:88, inputMode:"decimal" });
  var colHead = { fontSize:".62rem", fontWeight:600, letterSpacing:".08em", color:"var(--text3)" };
  var primaryBtn = { background:"var(--dirk)", border:"none", borderRadius:"var(--radius-sm)", padding:".5rem 1.25rem", fontSize:".84rem", color:"var(--bg)", cursor:"pointer", fontWeight:600, fontFamily:"inherit" };
  var ghostBtn   = { border:"1px solid var(--border2)", background:"var(--surface)", borderRadius:"var(--radius-sm)", padding:".5rem 1rem", fontSize:".82rem", cursor:"pointer", color:"var(--text2)", fontFamily:"inherit" };
  var addBtn     = { marginTop:".5rem", border:"1px dashed var(--border2)", background:"transparent", borderRadius:"var(--radius-sm)", padding:".35rem .75rem", fontSize:".78rem", color:"var(--text3)", cursor:"pointer", width:"100%", fontFamily:"inherit" };
  var delBtn     = { background:"none", border:"none", color:"var(--text3)", cursor:"pointer", fontSize:".9rem", borderRadius:6, padding:"6px 8px", minWidth:36, minHeight:36, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"inherit", WebkitTapHighlightColor:"transparent" };

  return (
    <>
      <style>{CSS_STR}</style>
      <div style={{ fontFamily:"DM Sans,sans-serif", background:"var(--bg)", minHeight:"100vh", color:"var(--text)" }}>

        {notif && (
          <div className="fade-in" style={{ position:"fixed", top:16, right:16, background:"var(--text)", color:"var(--bg)", borderRadius:10, padding:".6rem 1.1rem", fontSize:".82rem", fontWeight:500, zIndex:9999, boxShadow:"var(--shadow-md)" }}>
            {notif}
          </div>
        )}

        {syncModal && (
          <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.45)", zIndex:9998, display:"flex", alignItems:"center", justifyContent:"center", padding:"1rem" }} onClick={function(e){ if(e.target===e.currentTarget) setSyncModal(false); }}>
            <div style={{ background:"var(--surface)", borderRadius:"var(--radius)", boxShadow:"var(--shadow-md)", maxWidth:420, width:"100%", padding:"1.5rem" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"1.25rem" }}>
                <span style={{ fontWeight:700, fontSize:"1rem" }}>Sync code</span>
                <button onClick={function(){ setSyncModal(false); }} style={{ background:"none", border:"none", fontSize:"1.2rem", cursor:"pointer", color:"var(--text3)", lineHeight:1 }}>✕</button>
              </div>

              <div style={{ fontSize:".82rem", color:"var(--text2)", marginBottom:".75rem" }}>Jouw huidige code — kopieer deze en voer hem in op een ander apparaat.</div>
              <div style={{ display:"flex", gap:".5rem", marginBottom:"1.5rem" }}>
                <input readOnly value={_syncCode.v} style={{ flex:1, fontFamily:"monospace", fontSize:".8rem", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:6, padding:".45rem .6rem", color:"var(--text)" }}/>
                <button onClick={function(){ try { navigator.clipboard.writeText(_syncCode.v); notify("Gekopieerd"); } catch {} }} style={{ background:"var(--dirk-l)", color:"var(--dirk)", border:"1px solid var(--dirk-b)", borderRadius:6, cursor:"pointer", padding:".45rem .9rem", fontSize:".82rem", fontFamily:"inherit", fontWeight:600 }}>Kopieer</button>
              </div>

              <div style={{ fontSize:".82rem", color:"var(--text2)", marginBottom:".5rem" }}>Code van ander apparaat invoeren:</div>
              <div style={{ display:"flex", gap:".5rem" }}>
                <input value={syncInput} onChange={function(e){ setSyncInput(e.target.value); }} placeholder="Plak hier de sync code" style={{ flex:1, fontFamily:"monospace", fontSize:".8rem", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:6, padding:".45rem .6rem", color:"var(--text)" }}/>
                <button onClick={function(){ applySyncCode(syncInput); }} disabled={!syncInput.trim()} style={{ background:"var(--dirk)", color:"var(--bg)", border:"none", borderRadius:6, cursor:"pointer", padding:".45rem .9rem", fontSize:".82rem", fontFamily:"inherit", fontWeight:600, opacity: syncInput.trim() ? 1 : .45 }}>Koppelen</button>
              </div>
            </div>
          </div>
        )}

        {reviewPopup && (
          <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.45)", zIndex:9998, display:"flex", alignItems:"center", justifyContent:"center", padding:"1rem" }}>
            <div style={{ background:"var(--surface)", borderRadius:"var(--radius)", boxShadow:"var(--shadow-md)", maxWidth:500, width:"100%", maxHeight:"85vh", overflowY:"auto", padding:"1.5rem" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"1rem" }}>
                <div>
                  <h2 style={{ fontFamily:"Fraunces,serif", fontSize:"1.1rem", fontWeight:600, marginBottom:".3rem" }}>Terugblik {reviewPopup.month}</h2>
                  <p style={{ fontSize:".8rem", color:"var(--text2)", lineHeight:1.4 }}>Vink aan welke budgetten je wil bijstellen voor volgende maand.</p>
                </div>
                <button onClick={function(){ setReviewPopup(null); }} style={{ background:"none", border:"none", cursor:"pointer", fontSize:"1rem", color:"var(--text3)", padding:"0 0 0 .75rem", flexShrink:0 }}>✕</button>
              </div>
              <div style={{ border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", overflow:"hidden", marginBottom:"1.25rem" }}>
                <div style={{ display:"grid", gridTemplateColumns:"28px 1fr 70px 70px 70px", background:"var(--surface2)", padding:".4rem .75rem", borderBottom:"1px solid var(--border)" }}>
                  <span/>
                  {["Post","Gepland","Werkelijk","Verschil"].map(function(h,i){ return <span key={h} style={{ fontSize:".62rem", fontWeight:600, letterSpacing:".08em", color:"var(--text3)", textAlign:i===0?"left":"right" }}>{h.toUpperCase()}</span>; })}
                </div>
                {reviewPopup.diffs.map(function(d) {
                  var over = d.diff > 0;
                  var checked = !!reviewChecked[d.id];
                  return (
                    <label key={d.id} style={{ display:"grid", gridTemplateColumns:"28px 1fr 70px 70px 70px", padding:".5rem .75rem", borderBottom:"1px solid var(--border)", alignItems:"center", cursor:"pointer", background: checked ? "var(--dirk-l)" : "transparent" }}>
                      <input type="checkbox" checked={checked} onChange={function(){ setReviewChecked(function(c){ return Object.assign({},c,{[d.id]:!c[d.id]}); }); }} style={{ width:15, height:15, accentColor:"var(--dirk)", cursor:"pointer" }}/>
                      <span style={{ fontSize:".83rem" }}>{d.label}</span>
                      <span style={{ fontSize:".79rem", color:"var(--text2)", textAlign:"right" }}>{fmt(d.planned)}</span>
                      <span style={{ fontSize:".79rem", textAlign:"right" }}>{fmt(d.actual)}</span>
                      <span style={{ fontSize:".79rem", fontWeight:600, textAlign:"right", color: over ? "var(--red)" : "var(--green)" }}>{over ? "+" : ""}{fmt(d.diff)}</span>
                    </label>
                  );
                })}
              </div>
              <div style={{ display:"flex", gap:".6rem" }}>
                <button style={ghostBtn} onClick={function(){ setReviewPopup(null); }}>Overslaan</button>
                <button style={Object.assign({},primaryBtn,{flex:1})} onClick={function() {
                  var nextM = reviewPopup.monthIdx === 11 ? 0 : reviewPopup.monthIdx + 1;
                  var nextY = reviewPopup.monthIdx === 11 ? reviewPopup.year + 1 : reviewPopup.year;
                  var nextMk = nextY + "-" + nextM;
                  setData(function(d) {
                    var curMD = d.months[reviewPopup.year + "-" + reviewPopup.monthIdx];
                    var basePosts = curMD ? (curMD.posts||[]) : [];
                    var existing = d.months[nextMk];
                    var existPosts = existing ? (existing.posts||[]) : basePosts.map(function(p){ return Object.assign({},p); });
                    var updatedPosts = existPosts.map(function(p) {
                      if (reviewChecked[p.id]) {
                        var diff = reviewPopup.diffs.find(function(dx){ return dx.id === p.id; });
                        if (diff) return Object.assign({},p,{planned:diff.actual});
                      }
                      return p;
                    });
                    var ms = Object.assign({}, d.months);
                    ms[nextMk] = Object.assign({}, existing||{actuals:{}}, {posts:updatedPosts});
                    return Object.assign({}, d, {months:ms});
                  });
                  setReviewPopup(null);
                  setTab("plan");
                  setMonth(nextM);
                  if (nextY !== year) setYear(nextY);
                  notify("Budget bijgesteld voor " + MONTHS[nextM]);
                }}>Aanpassen &amp; volgende maand</button>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div style={{ background:"var(--surface)", borderBottom:"1px solid var(--border)", position:"sticky", top:0, zIndex:100 }}>
          <div style={{ maxWidth:960, margin:"0 auto", padding:"0 1.5rem" }}>

            <div className="header-inner" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"1rem 0 .75rem" }}>
              <div style={{ display:"flex", alignItems:"baseline", gap:".75rem" }}>
                <h1 style={{ fontFamily:"Fraunces,serif", fontWeight:600, fontSize:"1.4rem", letterSpacing:"-.01em" }}>Huishoudboekje</h1>
                <span style={{ fontFamily:"Fraunces,serif", fontStyle:"italic", fontWeight:300, fontSize:".95rem", color:"var(--text2)" }}>Dirk &amp; Shelley</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:".5rem", flexWrap:"wrap", justifyContent:"flex-end" }}>
                <button onClick={function(){ setDarkMode(function(d){ return !d; }); }} title={darkMode ? "Licht thema" : "Donker thema"} style={{ fontSize:".82rem", lineHeight:1, color:"var(--text3)", background:"none", border:"1px solid var(--border)", cursor:"pointer", padding:"3px 7px", borderRadius:6, fontFamily:"inherit", WebkitTapHighlightColor:"transparent" }}>
                  {darkMode ? "☀" : "☾"}
                </button>
                <button onClick={function(){ setPrivacyMode(function(p){ return !p; }); }} title={privacyMode ? "Bedragen tonen" : "Bedragen verbergen"} style={{ fontSize:".75rem", color: privacyMode ? "var(--dirk)" : "var(--text3)", background: privacyMode ? "var(--dirk-l)" : "none", border: privacyMode ? "1px solid var(--dirk-b)" : "1px solid var(--border)", cursor:"pointer", padding:"2px 8px", borderRadius:6, fontFamily:"inherit", WebkitTapHighlightColor:"transparent", fontWeight: privacyMode ? 600 : 400 }}>
                  {privacyMode ? "Verborgen" : "Verbergen"}
                </button>
                <button onClick={function(){ setSyncModal(true); setSyncInput(""); }} title="Sync code" style={{ fontSize:".75rem", color:"var(--text3)", background:"none", border:"1px solid var(--border)", cursor:"pointer", padding:"2px 8px", borderRadius:6, fontFamily:"inherit", WebkitTapHighlightColor:"transparent" }}>
                  Sync
                </button>
                <button onClick={manualSync} title={syncing ? "Bezig..." : lastSync ? "Gesynchroniseerd" : "Ophalen uit cloud"} style={{ display:"flex", alignItems:"center", gap:5, fontSize:".75rem", color:"var(--text3)", background:"none", border:"1px solid var(--border)", cursor:"pointer", padding:"2px 8px", borderRadius:6, fontFamily:"inherit", WebkitTapHighlightColor:"transparent" }}>
                  <div style={{ width:7, height:7, borderRadius:"50%", background: syncing ? "var(--orange)" : "var(--green)", flexShrink:0 }}/>
                  {syncing ? "Sync..." : "Nu sync"}
                </button>
                <span className="badge" style={{ color:DIRK.color,    background:DIRK.light,    border:"1px solid "+DIRK.border    }}>D {Math.round(ratioD*100)}%</span>
                <span className="badge" style={{ color:SHELLEY.color, background:SHELLEY.light, border:"1px solid "+SHELLEY.border }}>S {Math.round(ratioS*100)}%</span>
              </div>
            </div>

            <div style={{ display:"flex", alignItems:"center", gap:".5rem", paddingBottom:".4rem" }}>
              <button onClick={function(){ setYear(function(y){ return y-1; }); setMonth(11); }} style={{ background:"none", border:"none", cursor:"pointer", fontSize:"1.1rem", color:"var(--text3)", padding:"0 .2rem", fontFamily:"inherit", lineHeight:1 }}>‹</button>
              <span style={{ fontWeight:600, fontSize:".85rem", color:"var(--text2)", minWidth:"2.8rem", textAlign:"center" }}>{year}</span>
              <button onClick={function(){ setYear(function(y){ return y+1; }); setMonth(0); }} style={{ background:"none", border:"none", cursor:"pointer", fontSize:"1.1rem", color:"var(--text3)", padding:"0 .2rem", fontFamily:"inherit", lineHeight:1 }}>›</button>
            </div>

            <div style={{ display:"flex", gap:3, paddingBottom:".75rem", overflowX:"auto" }}>
              {MONTHS_S.map(function(m,i) {
                var isClosed = isMonthClosed(year, i) && i !== effectiveMonth;
                return (
                  <button key={i} onClick={function(){ setMonth(i); }}
                    style={{ padding:".35rem .65rem", minHeight:32, borderRadius:6, border:"1px solid", borderColor: month===i ? "var(--dirk)" : (isClosed ? "var(--green-b)" : "var(--border)"), background: month===i ? "var(--dirk-l)" : (isClosed ? "var(--green-l)" : "transparent"), color: month===i ? "var(--dirk)" : (isClosed ? "var(--green)" : "var(--text3)"), cursor:"pointer", fontSize:".72rem", fontWeight: month===i ? 600 : (isClosed ? 500 : 400), fontFamily:"inherit", WebkitTapHighlightColor:"transparent" }}>
                    {m}
                  </button>
                );
              })}
            </div>

            <div className="kpi-grid" style={{ paddingBottom:"1rem" }}>
              {[
                { l:"Inkomen",     v:totInk,  c:"var(--green)",  bg:"var(--green-l)"  },
                { l:"Lasten samen", v:sV+sR,   c:"var(--red)",    bg:"var(--red-l)"    },
                { l:"Vrij Dirk",    v:availD,  c:DIRK.color,      bg:DIRK.light        },
                { l:"Vrij Shelley", v:availS,  c:SHELLEY.color,   bg:SHELLEY.light     },
                { l:"Sparen",      v:totSpaar,c:"var(--violet)", bg:"var(--violet-l)" },
              ].map(function(item, idx) {
                return (
                  <div key={item.l} className={"kpi-"+(idx+1)} style={{ background:item.bg, borderRadius:"var(--radius-sm)", padding:".6rem .75rem", border:"1px solid "+item.c+"22" }}>
                    <div style={{ fontSize:".62rem", fontWeight:600, letterSpacing:".08em", color:item.c, marginBottom:.2, opacity:.7 }}>{item.l.toUpperCase()}</div>
                    <div style={{ fontSize:".95rem", fontWeight:600, color: item.v < 0 ? "var(--red)" : item.c }}>{fmt(item.v)}</div>
                  </div>
                );
              })}
            </div>

            <div style={{ display:"flex", borderTop:"1px solid var(--border)", overflowX:"auto", marginLeft:"-1.5rem", paddingLeft:"1.5rem", marginRight:"-1.5rem", paddingRight:"1.5rem" }}>
              {[["plan","Maandplan"],["sparen","Sparen"],["resultaat","Resultaat"],["check","Maandcheck"]].map(function(pair) {
                return <button key={pair[0]} className={"tab-btn"+(tab===pair[0]?" active":"")} onClick={function(){ setTab(pair[0]); }}>{pair[1]}</button>;
              })}
            </div>
          </div>
        </div>

        <div style={{ maxWidth:960, margin:"0 auto", padding:"1.5rem" }} className="fade-in">

          {/* MAANDPLAN */}
          {tab === "plan" && (
            <div>
              <Card>
                <Sec>Inkomen</Sec>
                <div className="two-col">
                  {[[DIRK,"dirk"],[SHELLEY,"shelley"]].map(function(pair) {
                    var u = pair[0], uid = pair[1];
                    return (
                      <div key={uid} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:".65rem .85rem", background:u.light, borderRadius:"var(--radius-sm)", border:"1px solid "+u.border }}>
                        <div>
                          <div style={{ fontSize:".75rem", fontWeight:600, color:u.color, marginBottom:.2 }}>{u.name}</div>
                          <div style={{ fontSize:".72rem", color:"var(--text2)" }}>Netto salaris</div>
                        </div>
                        <NumInput accentColor={u.color} value={data.inkomen[uid]} onChange={function(v){ var n=parseFloat(v); if(!isNaN(n)){ setData(function(d){ var ink=Object.assign({},d.inkomen); ink[uid]=n; return Object.assign({},d,{inkomen:ink}); }); }}}/>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".85rem" }}>
                  <Sec>Extra inkomsten</Sec>
                  {extraInk > 0 && <span style={{ fontSize:".82rem", fontWeight:600, color:"var(--green)" }}>{fmt(extraInk)}</span>}
                </div>
                {extraItems.length === 0 && (
                  <div style={{ fontSize:".78rem", color:"var(--text3)", marginBottom:".6rem" }}>
                    Bijv. kinderopvangtoeslag, teruggave belasting, bonus
                  </div>
                )}
                {extraItems.map(function(item) {
                  return (
                    <div key={item.id} className="post-row row-hover" style={{ padding:".3rem .25rem", marginBottom:".15rem" }}>
                      <input value={item.label} onChange={function(e){ updateExtraInk(item.id,"label",e.target.value); }} style={Object.assign({},inpFull,{border:"none",borderBottom:"1px solid var(--border2)",borderRadius:0,background:"transparent",fontSize:".85rem"})}/>
                      <NumInput value={item.planned||""} onChange={function(v){ updateExtraInk(item.id,"planned",v); }} placeholder="0" accentColor="var(--green)"/>
                      <button style={delBtn} onClick={function(){ deleteExtraInk(item.id); }}
                        onMouseEnter={function(e){ e.target.style.color="var(--red)"; e.target.style.background="var(--red-l)"; }}
                        onMouseLeave={function(e){ e.target.style.color="var(--text3)"; e.target.style.background="none"; }}>✕</button>
                    </div>
                  );
                })}
                <button style={addBtn} onClick={addExtraInk}
                  onMouseEnter={function(e){ e.target.style.borderColor="var(--green)"; e.target.style.color="var(--green)"; }}
                  onMouseLeave={function(e){ e.target.style.borderColor="var(--border2)"; e.target.style.color="var(--text3)"; }}>
                  + Extra inkomsten toevoegen
                </button>
              </Card>

              {groups.map(function(group) {
                var gPosts = posts.filter(function(p){ return p.group === group.id; });
                var total  = gPosts.reduce(function(s,p){ return s+(p.planned||0); }, 0);
                var owner  = group.id==="dirk" ? DIRK : group.id==="shelley" ? SHELLEY : null;
                return (
                  <Card key={group.id}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".85rem" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:".5rem" }}>
                        {owner && <div style={{ width:8, height:8, borderRadius:"50%", background:owner.color }}/>}
                        <Sec>{group.label}</Sec>
                      </div>
                      <span style={{ fontSize:".82rem", fontWeight:600, color:"var(--text2)" }}>{fmt(total)}</span>
                    </div>
                    <div className="post-row" style={{ paddingBottom:".4rem", borderBottom:"1px solid var(--border)", marginBottom:".4rem" }}>
                      <span style={colHead}>POST</span>
                      <span style={Object.assign({},colHead,{textAlign:"right"})}>BEDRAG</span>
                      <span/>
                    </div>
                    {gPosts.map(function(post) {
                      var isOver = dragOverId === post.id && dragPostId !== post.id;
                      return (
                        <div key={post.id} className="post-row row-hover"
                          draggable
                          onDragStart={function(e){ handleDragStart(e, post.id); }}
                          onDragOver={function(e){ handleDragOver(e, post.id); }}
                          onDrop={function(e){ handleDrop(e, post.id); }}
                          onDragEnd={handleDragEnd}
                          style={{ padding:".3rem .25rem", marginBottom:".15rem", opacity: dragPostId===post.id ? .4 : 1, borderTop: isOver ? "2px solid var(--dirk)" : "2px solid transparent", cursor:"grab" }}>
                          <input value={post.label} onChange={function(e){ updatePost(post.id,"label",e.target.value); }} style={Object.assign({},inpFull,{border:"none",borderBottom:"1px solid var(--border2)",borderRadius:0,background:"transparent",fontSize:".85rem",cursor:"text"})}/>
                          <NumInput value={post.planned||""} onChange={function(v){ updatePost(post.id,"planned",v); }} placeholder="0" accentColor={owner ? owner.color : undefined}/>
                          <button style={delBtn} onClick={function(){ deletePost(post.id); }}
                            onMouseEnter={function(e){ e.target.style.color="var(--red)"; e.target.style.background="var(--red-l)"; }}
                            onMouseLeave={function(e){ e.target.style.color="var(--text3)"; e.target.style.background="none"; }}>✕</button>
                        </div>
                      );
                    })}
                    <button style={addBtn} onClick={function(){ addPost(group.id); }}
                      onMouseEnter={function(e){ e.target.style.borderColor="var(--dirk)"; e.target.style.color="var(--dirk)"; }}
                      onMouseLeave={function(e){ e.target.style.borderColor="var(--border2)"; e.target.style.color="var(--text3)"; }}>
                      + Post toevoegen
                    </button>
                  </Card>
                );
              })}

              <div style={{ padding:".85rem 1.1rem", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", fontSize:".82rem", color:"var(--text2)" }}>
                Klaar? Ga naar{" "}
                <button onClick={function(){ setTab("sparen"); }} style={{ border:"none", background:"none", color:"var(--dirk)", cursor:"pointer", fontSize:".82rem", fontWeight:600, padding:0, fontFamily:"inherit", textDecoration:"underline" }}>
                  Sparen &amp; Beleggen
                </button>
              </div>
            </div>
          )}

          {/* SPAREN */}
          {tab === "sparen" && (
            <div>
              <div className="two-col" style={{ marginBottom:"1rem" }}>
                <AvailBar user={DIRK}    available={availD} allocated={allocD}/>
                <AvailBar user={SHELLEY} available={availS} allocated={allocS}/>
              </div>

              {/* Sparen & Buffer */}
              <Card>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".85rem" }}>
                  <Sec>Sparen &amp; Buffer</Sec>
                  <span style={{ fontSize:".82rem", fontWeight:600, color:DIRK.color }}>{fmt(totSpaarOnly + kinderopvangPlan)}</span>
                </div>
                <div className="spaar-row" style={{ paddingBottom:".4rem", borderBottom:"1px solid var(--border)", marginBottom:".5rem" }}>
                  {["Naam","Persoon","Bedrag",""].map(function(h,i){ return <span key={i} style={Object.assign({},colHead,{textAlign:i===2?"right":"left"})}>{h.toUpperCase()}</span>; })}
                </div>
                {spaarMonth.filter(function(p){ return p.type === "sparen" || p.type === "kinderopvang"; }).map(function(p) {
                  var u = p.owner === "samen" ? null : USERS.find(function(u){ return u.id===p.owner; });
                  var isOver = dragSpaarOver === p.id && dragSpaarId !== p.id;
                  return (
                    <div key={p.id} className="spaar-row row-hover"
                      draggable onDragStart={function(e){ handleSpaarDragStart(e,p.id); }} onDragOver={function(e){ handleSpaarDragOver(e,p.id); }} onDrop={function(e){ handleSpaarDrop(e,p.id); }} onDragEnd={handleSpaarDragEnd}
                      style={{ padding:".3rem .25rem", marginBottom:".15rem", opacity: dragSpaarId===p.id?.4:1, borderTop: isOver?"2px solid var(--dirk)":"2px solid transparent", cursor:"grab" }}>
                      <input value={p.label} onChange={function(e){ updateSpaar(p.id,"label",e.target.value); }} style={Object.assign({},inpFull,{border:"none",background:"transparent",fontSize:".85rem",cursor:"text"})}/>
                      {p.owner === "samen"
                        ? <span style={{ fontSize:".75rem", color:"var(--text3)", padding:".3rem 0" }}>Samen</span>
                        : <select value={p.owner} onChange={function(e){ updateSpaar(p.id,"owner",e.target.value); }}
                            style={{ border:"1px solid var(--border2)", borderRadius:6, padding:".3rem .4rem", fontSize:".78rem", color: u ? u.color : "inherit", background: u ? u.light : "var(--surface)", fontFamily:"inherit", outline:"none" }}>
                            <option value="dirk">Dirk</option>
                            <option value="shelley">Shelley</option>
                          </select>
                      }
                      <NumInput value={p.planned||""} onChange={function(v){ updateSpaar(p.id,"planned",v); }} placeholder="0" accentColor={u ? u.color : undefined}/>
                      <button style={delBtn} onClick={function(){ saveSpaar(spaarMonth.filter(function(x){ return x.id!==p.id; })); }}
                        onMouseEnter={function(e){ e.target.style.color="var(--red)"; e.target.style.background="var(--red-l)"; }}
                        onMouseLeave={function(e){ e.target.style.color="var(--text3)"; e.target.style.background="none"; }}>✕</button>
                    </div>
                  );
                })}
                <button style={addBtn} onClick={function(){ saveSpaar([...spaarMonth,{id:newId(),owner:"dirk",label:"Nieuw potje",planned:0,actual:null,type:"sparen"}]); }}
                  onMouseEnter={function(e){ e.target.style.borderColor=DIRK.color; e.target.style.color=DIRK.color; }}
                  onMouseLeave={function(e){ e.target.style.borderColor="var(--border2)"; e.target.style.color="var(--text3)"; }}>
                  + Potje toevoegen
                </button>
              </Card>

              {/* Eigen spaarrekeningen */}
              <Card>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".85rem" }}>
                  <Sec>Eigen spaarrekeningen</Sec>
                  <span style={{ fontSize:".82rem", fontWeight:600, color:"var(--text2)" }}>{fmt(spaarMonth.filter(function(p){ return p.type==="eigen"; }).reduce(function(s,p){ return s+(p.planned||0); },0))}</span>
                </div>
                <div style={{ fontSize:".75rem", color:"var(--text3)", marginBottom:".75rem" }}>Niet meegenomen in maandcheck</div>
                <div className="spaar-row" style={{ paddingBottom:".4rem", borderBottom:"1px solid var(--border)", marginBottom:".5rem" }}>
                  {["Naam","Persoon","Bedrag",""].map(function(h,i){ return <span key={i} style={Object.assign({},colHead,{textAlign:i===2?"right":"left"})}>{h.toUpperCase()}</span>; })}
                </div>
                {spaarMonth.filter(function(p){ return p.type === "eigen"; }).map(function(p) {
                  var u = USERS.find(function(u){ return u.id===p.owner; });
                  var isOver = dragSpaarOver === p.id && dragSpaarId !== p.id;
                  return (
                    <div key={p.id} className="spaar-row row-hover"
                      draggable onDragStart={function(e){ handleSpaarDragStart(e,p.id); }} onDragOver={function(e){ handleSpaarDragOver(e,p.id); }} onDrop={function(e){ handleSpaarDrop(e,p.id); }} onDragEnd={handleSpaarDragEnd}
                      style={{ padding:".3rem .25rem", marginBottom:".15rem", opacity: dragSpaarId===p.id?.4:1, borderTop: isOver?"2px solid var(--dirk)":"2px solid transparent", cursor:"grab" }}>
                      <input value={p.label} onChange={function(e){ updateSpaar(p.id,"label",e.target.value); }} style={Object.assign({},inpFull,{border:"none",background:"transparent",fontSize:".85rem",cursor:"text"})}/>
                      <select value={p.owner} onChange={function(e){ updateSpaar(p.id,"owner",e.target.value); }}
                        style={{ border:"1px solid var(--border2)", borderRadius:6, padding:".3rem .4rem", fontSize:".78rem", color: u ? u.color : "inherit", background: u ? u.light : "var(--surface)", fontFamily:"inherit", outline:"none" }}>
                        <option value="dirk">Dirk</option>
                        <option value="shelley">Shelley</option>
                      </select>
                      <NumInput value={p.planned||""} onChange={function(v){ updateSpaar(p.id,"planned",v); }} placeholder="0" accentColor={u ? u.color : undefined}/>
                      <button style={delBtn} onClick={function(){ saveSpaar(spaarMonth.filter(function(x){ return x.id!==p.id; })); }}
                        onMouseEnter={function(e){ e.target.style.color="var(--red)"; e.target.style.background="var(--red-l)"; }}
                        onMouseLeave={function(e){ e.target.style.color="var(--text3)"; e.target.style.background="none"; }}>✕</button>
                    </div>
                  );
                })}
                <button style={addBtn} onClick={function(){ saveSpaar([...spaarMonth,{id:newId(),owner:"dirk",label:"Spaarrekening",planned:0,actual:null,type:"eigen"}]); }}
                  onMouseEnter={function(e){ e.target.style.borderColor=DIRK.color; e.target.style.color=DIRK.color; }}
                  onMouseLeave={function(e){ e.target.style.borderColor="var(--border2)"; e.target.style.color="var(--text3)"; }}>
                  + Eigen rekening toevoegen
                </button>
              </Card>

              {/* Beleggen */}
              <Card>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".85rem" }}>
                  <Sec>Beleggen</Sec>
                  <span style={{ fontSize:".82rem", fontWeight:600, color:"var(--violet)" }}>{fmt(totBeleg)}</span>
                </div>
                <div className="spaar-row" style={{ paddingBottom:".4rem", borderBottom:"1px solid var(--border)", marginBottom:".5rem" }}>
                  {["Naam","Persoon","Bedrag",""].map(function(h,i){ return <span key={i} style={Object.assign({},colHead,{textAlign:i===2?"right":"left"})}>{h.toUpperCase()}</span>; })}
                </div>
                {spaarMonth.filter(function(p){ return p.type === "beleggen"; }).map(function(p) {
                  var u = USERS.find(function(u){ return u.id===p.owner; });
                  var isOver = dragSpaarOver === p.id && dragSpaarId !== p.id;
                  return (
                    <div key={p.id} className="spaar-row row-hover"
                      draggable onDragStart={function(e){ handleSpaarDragStart(e,p.id); }} onDragOver={function(e){ handleSpaarDragOver(e,p.id); }} onDrop={function(e){ handleSpaarDrop(e,p.id); }} onDragEnd={handleSpaarDragEnd}
                      style={{ padding:".3rem .25rem", marginBottom:".15rem", opacity: dragSpaarId===p.id?.4:1, borderTop: isOver?"2px solid var(--violet)":"2px solid transparent", cursor:"grab" }}>
                      <input value={p.label} onChange={function(e){ updateSpaar(p.id,"label",e.target.value); }} style={Object.assign({},inpFull,{border:"none",background:"transparent",fontSize:".85rem",cursor:"text"})}/>
                      <select value={p.owner} onChange={function(e){ updateSpaar(p.id,"owner",e.target.value); }}
                        style={{ border:"1px solid var(--border2)", borderRadius:6, padding:".3rem .4rem", fontSize:".78rem", color: u ? u.color : "inherit", background: u ? u.light : "var(--surface)", fontFamily:"inherit", outline:"none" }}>
                        <option value="dirk">Dirk</option>
                        <option value="shelley">Shelley</option>
                      </select>
                      <NumInput value={p.planned||""} onChange={function(v){ updateSpaar(p.id,"planned",v); }} placeholder="0" accentColor="var(--violet)"/>
                      <button style={delBtn} onClick={function(){ saveSpaar(spaarMonth.filter(function(x){ return x.id!==p.id; })); }}
                        onMouseEnter={function(e){ e.target.style.color="var(--red)"; e.target.style.background="var(--red-l)"; }}
                        onMouseLeave={function(e){ e.target.style.color="var(--text3)"; e.target.style.background="none"; }}>✕</button>
                    </div>
                  );
                })}
                <button style={Object.assign({},addBtn,{borderColor:"var(--violet-b)",color:"var(--violet)"})} onClick={function(){ saveSpaar([...spaarMonth,{id:newId(),owner:"dirk",label:"Nieuwe belegging",planned:0,actual:null,type:"beleggen"}]); }}
                  onMouseEnter={function(e){ e.target.style.borderColor="var(--violet)"; e.target.style.color="var(--violet)"; }}
                  onMouseLeave={function(e){ e.target.style.borderColor="var(--violet-b)"; e.target.style.color="var(--violet)"; }}>
                  + Belegging toevoegen
                </button>
                <div style={{ marginTop:"1rem", paddingTop:".75rem", borderTop:"1px solid var(--border)", display:"flex", justifyContent:"space-between", fontSize:".84rem" }}>
                  <span style={{ color:"var(--text2)" }}>Totaal verdeeld</span>
                  <span style={{ fontWeight:600, color:"var(--violet)" }}>{fmt(totSpaar)}</span>
                </div>
              </Card>

              {/* Spaarsaldo */}
              <Card style={{ marginTop:"1rem" }}>
                <Sec>Spaarsaldo</Sec>
                <div style={{ display:"flex", flexDirection:"column", gap:".6rem" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <span style={{ fontSize:".84rem", color:"var(--text2)" }}>
                      Huidig saldo
                      {monthData.spaarBegin == null && prevMonthSpaarEind != null && (
                        <span style={{ fontSize:".75rem", color:"var(--text3)", marginLeft:".4rem" }}>(vorige maand: {fmt(prevMonthSpaarEind)})</span>
                      )}
                    </span>
                    <DecInput
                      value={monthData.spaarBegin != null ? monthData.spaarBegin : null}
                      onCommit={function(v){ saveMonthData(Object.assign({}, monthData, { spaarBegin: v })); }}
                      placeholder={prevMonthSpaarEind != null ? String(Math.round(prevMonthSpaarEind)) : "Voer in..."}
                      style={{ textAlign:"right", width:"9rem", fontSize:".88rem", fontWeight:600 }}
                    />
                  </div>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <span style={{ fontSize:".84rem", color:"var(--text2)" }}>Geplande bijdrage</span>
                    <span style={{ fontWeight:600, fontSize:".88rem", color:"var(--green)" }}>{fmt(totSpaarOnly + kinderopvangPlan)}</span>
                  </div>
                  <div style={{ borderTop:"1px solid var(--border)", paddingTop:".5rem", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <span style={{ fontSize:".84rem", color:"var(--text2)" }}>Verwacht eindstand</span>
                    <span style={{ fontWeight:700, fontSize:".9rem" }}>{effectiveSpaarBegin != null ? fmt(effectiveSpaarBegin + totSpaarOnly + kinderopvangPlan) : "—"}</span>
                  </div>
                  {monthData.spaarEind != null && effectiveSpaarBegin != null && (
                    <>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                        <span style={{ fontSize:".84rem", color:"var(--text2)" }}>Werkelijk eindsaldo</span>
                        <span style={{ fontWeight:600, fontSize:".88rem" }}>{fmt(monthData.spaarEind)}</span>
                      </div>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                        <span style={{ fontSize:".84rem", color:"var(--text2)" }}>Gespaard deze maand</span>
                        <span style={{ fontWeight:600, fontSize:".88rem", color: werkelijkGespaard != null && werkelijkGespaard >= 0 ? "var(--green)" : "var(--red)" }}>{werkelijkGespaard != null ? fmt(werkelijkGespaard) : "—"}</span>
                      </div>
                      <div style={{ borderTop:"1px solid var(--border)", paddingTop:".5rem", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                        <span style={{ fontSize:".84rem", color:"var(--text2)" }}>Verschil vs gepland</span>
                        {(function(){
                          var diff = (werkelijkGespaard || 0) - (totSpaarOnly + kinderopvangPlan);
                          return (
                            <span style={{ fontWeight:700, fontSize:".9rem", color: diff >= 0 ? "var(--green)" : "var(--red)" }}>
                              {diff >= 0 ? "+" : ""}{fmt(diff)}
                            </span>
                          );
                        })()}
                      </div>
                    </>
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* RESULTAAT */}
          {tab === "resultaat" && (
            <div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"1rem", marginBottom:"1rem" }}>
                {[[DIRK,"dirk",ratioD,availD,allocD],[SHELLEY,"shelley",ratioS,availS,allocS]].map(function(arr) {
                  var u=arr[0], uid=arr[1], ratio=arr[2], avail=arr[3], alloc=arr[4];
                  var naSpaar = avail - alloc;
                  return (
                    <Card key={uid} style={{ borderTop:"3px solid "+u.color }}>
                      <div style={{ display:"flex", alignItems:"center", gap:".5rem", marginBottom:"1rem" }}>
                        <div style={{ width:10, height:10, borderRadius:"50%", background:u.color }}/>
                        <span style={{ fontWeight:600, fontSize:".9rem" }}>{u.name}</span>
                      </div>
                      {[
                        ["Inkomen",                                      data.inkomen[uid],                                 "var(--green)"  ],
                        ["Samen ("+Math.round(ratio*100)+"%)",           -((sV+sR)*ratio),                                 "var(--red)"    ],
                        ["Eigen lasten",                                 -((groupTotals[uid]&&groupTotals[uid].planned)||0),"var(--red)"    ],
                      ].map(function(row) {
                        var l=row[0], v=row[1], c=row[2];
                        var isSamen = l.indexOf("Samen") === 0;
                        return (
                          <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:".3rem 0", borderBottom:"1px solid var(--border)", fontSize:".82rem" }}>
                            <div>
                              <span style={{ color:"var(--text2)" }}>{l}</span>
                              {isSamen && <div style={{ fontSize:".68rem", color:"var(--text3)", marginTop:".1rem" }}>Over te maken: {fmt(Math.abs((sV+sR)*ratio))}</div>}
                            </div>
                            <span style={{ color:c, fontWeight:500 }}>{v>=0?"+":"-"}{fmt(Math.abs(v))}</span>
                          </div>
                        );
                      })}
                      {extraInk > 0 && (
                        <div style={{ display:"flex", justifyContent:"space-between", padding:".3rem 0", borderBottom:"1px solid var(--border)", fontSize:".82rem" }}>
                          <span style={{ color:"var(--text2)" }}>Extra inkomsten</span>
                          <span style={{ color:"var(--green)", fontWeight:500 }}>+{fmt(extraInk*ratio)}</span>
                        </div>
                      )}
                      <div style={{ display:"flex", justifyContent:"space-between", padding:".65rem 0 .4rem", fontSize:".88rem" }}>
                        <span style={{ color:"var(--text2)", fontWeight:500 }}>Vrij voor sparen</span>
                        <span style={{ color:u.color, fontWeight:700 }}>{fmt(avail)}</span>
                      </div>
                      <Bar value={alloc} max={avail} color={u.color} height={4}/>
                      {["sparen","beleggen"].map(function(typeKey) {
                        var typePots = spaarMonth.filter(function(p){ return p.owner===uid && (typeKey==="beleggen" ? p.type==="beleggen" : p.type !== "beleggen"); });
                        if (!typePots.length) return null;
                        var typeColor = typeKey === "beleggen" ? "var(--violet)" : u.color;
                        return (
                          <div key={typeKey}>
                            <div style={{ fontSize:".68rem", color:"var(--text3)", margin:".5rem 0 .2rem", fontWeight:600, letterSpacing:".06em" }}>{typeKey === "beleggen" ? "BELEGGEN" : "SPAREN"}</div>
                            {typePots.map(function(p) {
                              return (
                                <div key={p.id} style={{ display:"flex", justifyContent:"space-between", fontSize:".76rem", marginBottom:".18rem" }}>
                                  <span style={{ color:"var(--text3)" }}>{p.label}</span>
                                  <span style={{ color:typeColor }}>-{fmt(p.planned)}</span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                      <div style={{ borderTop:"1px solid var(--border)", marginTop:".55rem", paddingTop:".55rem", display:"flex", justifyContent:"space-between" }}>
                        <span style={{ fontSize:".88rem", fontWeight:600 }}>Over na sparen</span>
                        <span style={{ fontSize:"1rem", fontWeight:700, color: naSpaar>=0 ? "var(--green)" : "var(--red)" }}>{fmt(naSpaar)}</span>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <Card>
                <Sec>Spaardoel</Sec>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".4rem" }}>
                  <span style={{ fontSize:".82rem", color:"var(--text2)" }}>Sparen &amp; buffer</span>
                  <span style={{ fontWeight:600, color:DIRK.color, fontSize:".82rem" }}>{fmt(totSpaarOnly + kinderopvangPlan)}</span>
                </div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".5rem" }}>
                  <span style={{ fontSize:".82rem", color:"var(--text2)" }}>Beleggen</span>
                  <span style={{ fontWeight:600, color:"var(--violet)", fontSize:".82rem" }}>{fmt(totBeleg)}</span>
                </div>
                <div style={{ borderTop:"1px solid var(--border)", paddingTop:".4rem", display:"flex", justifyContent:"space-between", marginBottom:".5rem" }}>
                  <span style={{ fontSize:".84rem", color:"var(--text2)" }}>Totaal gepland</span>
                  <span style={{ fontWeight:700, color:"var(--text1)" }}>{fmt(totSpaar)}</span>
                </div>
                {monthData.spaarEind != null && effectiveSpaarBegin != null && (
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".5rem" }}>
                    <span style={{ fontSize:".82rem", color:"var(--text2)" }}>Eindstand spaargeld</span>
                    {(function(){
                      var diff = (werkelijkGespaard || 0) - (totSpaarOnly + kinderopvangPlan);
                      return (
                        <span style={{ fontWeight:600, fontSize:".82rem", color: diff >= 0 ? "var(--green)" : "var(--red)" }}>
                          {fmt(monthData.spaarEind)}{" "}
                          <span style={{ fontSize:".75rem", fontWeight:400 }}>({diff >= 0 ? "+" : ""}{fmt(diff)})</span>
                        </span>
                      );
                    })()}
                  </div>
                )}
                <Bar value={totSpaarAct} max={totSpaar > 0 ? totSpaar : 1} color={totSpaarAct>=totSpaar?"var(--green)":totSpaarAct>=(totSpaar*0.8)?"var(--orange)":"var(--red)"} height={8}/>
                <div style={{ display:"flex", gap:"1.5rem", marginTop:".6rem", fontSize:".78rem", color:"var(--text2)" }}>
                  <span>Dirk: <strong style={{ color:DIRK.color }}>{fmt(allocD)}</strong></span>
                  <span>Shelley: <strong style={{ color:SHELLEY.color }}>{fmt(allocS)}</strong></span>
                </div>
              </Card>

              <Card>
                <Sec>Gespaard per maand - {year}</Sec>
                <BarChart data={chartData}/>
                <div style={{ display:"flex", gap:"1rem", marginTop:".75rem", fontSize:".72rem", color:"var(--text3)", flexWrap:"wrap" }}>
                  <span style={{ display:"flex", alignItems:"center", gap:4 }}>
                    <span style={{ width:8, height:12, borderRadius:2, background:"var(--surface2)", border:"1px solid var(--border)", display:"inline-block" }}/>
                    Gepland
                  </span>
                  {[["var(--dirk)","Deze maand"],["var(--green)","Doel gehaald"],["var(--border2)","Onder doel"]].map(function(pair) {
                    return (
                      <span key={pair[1]} style={{ display:"flex", alignItems:"center", gap:4 }}>
                        <span style={{ width:8, height:12, borderRadius:2, background:pair[0], display:"inline-block" }}/>
                        {pair[1]}
                      </span>
                    );
                  })}
                </div>
              </Card>

              <Card>
                <Sec>Uitgaven per categorie — {year}</Sec>
                {yearlyGroupData.groups.map(function(g) {
                  var barData = yearlyGroupData.months.map(function(row) {
                    var gd = row.groups[g.id] || { planned:0, actual:0, hasActual:false };
                    return { label:row.label, value:gd.hasActual ? gd.actual : 0, planned:gd.planned, current:row.current };
                  });
                  var gColor = GROUP_COLORS[g.id] || "var(--dirk)";
                  var hasData = barData.some(function(b){ return b.planned > 0 || b.value > 0; });
                  if (!hasData) return null;
                  return (
                    <div key={g.id} style={{ marginBottom:"1.2rem" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:".4rem", marginBottom:".5rem" }}>
                        <div style={{ width:8, height:8, borderRadius:2, background:gColor, flexShrink:0 }}/>
                        <span style={{ fontSize:".78rem", fontWeight:600, color:"var(--text2)" }}>{g.label}</span>
                      </div>
                      <GroupBarChart data={barData} color={gColor}/>
                    </div>
                  );
                })}
                <div style={{ display:"flex", gap:"1rem", marginTop:".5rem", fontSize:".72rem", color:"var(--text3)", flexWrap:"wrap" }}>
                  {[["var(--surface2)","Gepland","1px solid var(--border)"],["var(--green)","Onder budget","none"],["var(--red)","Boven budget","none"]].map(function(arr) {
                    return (
                      <span key={arr[1]} style={{ display:"flex", alignItems:"center", gap:4 }}>
                        <span style={{ width:8, height:12, borderRadius:2, background:arr[0], border:arr[2], display:"inline-block" }}/>
                        {arr[1]}
                      </span>
                    );
                  })}
                </div>
              </Card>

              <Card>
                <Sec>Aandachtspunten — {year}</Sec>
                {patternData.length === 0 ? (
                  <div style={{ display:"flex", alignItems:"center", gap:".5rem", padding:".75rem", background:"var(--green-l)", borderRadius:"var(--radius-sm)", border:"1px solid var(--green-b)" }}>
                    <span style={{ fontSize:".9rem" }}>✓</span>
                    <span style={{ fontSize:".82rem", color:"var(--text2)" }}>Geen structurele overschrijdingen gevonden dit jaar</span>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize:".75rem", color:"var(--text3)", marginBottom:".75rem" }}>{patternData.length} post{patternData.length > 1 ? "s" : ""} regelmatig boven budget</div>
                    {patternData.map(function(p) {
                      var gColor = GROUP_COLORS[p.group] || "var(--dirk)";
                      return (
                        <div key={p.label+p.group} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:".6rem .75rem", marginBottom:".4rem", background:"var(--surface2)", borderRadius:"var(--radius-sm)", border:"1px solid var(--border2)" }}>
                          <div>
                            <div style={{ display:"flex", alignItems:"center", gap:".35rem" }}>
                              <div style={{ width:7, height:7, borderRadius:"50%", background:gColor, flexShrink:0 }}/>
                              <span style={{ fontSize:".84rem", fontWeight:500, color:"var(--text)" }}>{p.label}</span>
                            </div>
                            <div style={{ fontSize:".7rem", color:"var(--text3)", marginTop:".1rem", marginLeft:"1.05rem" }}>{p.groupLabel}</div>
                          </div>
                          <div style={{ textAlign:"right" }}>
                            <div style={{ fontSize:".75rem", color:"var(--red)", fontWeight:600 }}>ø +{fmt(p.avgOver)}</div>
                            <div style={{ fontSize:".68rem", color:"var(--text3)" }}>{p.overCount}/{p.totalClosed} maanden</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* MAANDCHECK */}
          {tab === "check" && (
            <div>
              <Card>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".85rem" }}>
                  <Sec>Bankimport - Rabobank CSV</Sec>
                  {Object.keys(memory).length > 0 && (
                    <span className="badge" style={{ color:"var(--green)", background:"var(--green-l)", border:"1px solid var(--green-b)", cursor:"default" }}
                      title="Geleerde patronen worden automatisch herkend bij volgende import">
                      {Object.keys(memory).length} patronen geleerd
                    </span>
                  )}
                </div>

                <div style={{ flexWrap:"wrap", gap:".5rem", marginBottom:"1rem", display:"flex" }}>
                  {[["samen","Gezamenlijk","var(--green)","var(--green-l)","var(--green-b)"],[DIRK.id,"Dirk",DIRK.color,DIRK.light,DIRK.border],[SHELLEY.id,"Shelley",SHELLEY.color,SHELLEY.light,SHELLEY.border]].map(function(arr) {
                    var id=arr[0], label=arr[1], col=arr[2], bg=arr[3], brd=arr[4];
                    return (
                      <button key={id} onClick={function(){ setImportAcct(id); if(importStep!=="preview") setImportStep("idle"); }}
                        style={{ flex:1, padding:".5rem", borderRadius:"var(--radius-sm)", border:"2px solid", borderColor: importAcct===id ? col : (brd||"var(--border)"), background: importAcct===id ? bg : "var(--surface)", color: importAcct===id ? col : "var(--text2)", cursor:"pointer", fontSize:".8rem", fontWeight:600, fontFamily:"inherit" }}>
                        {label}
                      </button>
                    );
                  })}
                </div>

                {importStep === "idle" && (
                  <div>
                    <div onClick={function(){ fileRef.current.click(); }}
                      style={{ border:"2px dashed var(--border2)", borderRadius:"var(--radius)", padding:"2rem", textAlign:"center", cursor:"pointer", background:"var(--surface2)" }}
                      onMouseEnter={function(e){ e.currentTarget.style.borderColor="var(--dirk)"; e.currentTarget.style.background="var(--dirk-l)"; }}
                      onMouseLeave={function(e){ e.currentTarget.style.borderColor="var(--border2)"; e.currentTarget.style.background="var(--surface2)"; }}>
                      <div style={{ fontSize:"1.75rem", marginBottom:".4rem" }}>📂</div>
                      <div style={{ fontSize:".88rem", fontWeight:500 }}>Klik om Rabobank CSV te selecteren</div>
                      <div style={{ fontSize:".73rem", color:"var(--text3)", marginTop:.25 }}>Twijfelgevallen worden eerst aan jou voorgelegd</div>
                    </div>
                    <input ref={fileRef} type="file" accept=".csv,.txt" onChange={handleFile} style={{ display:"none" }}/>
                    {csvError && <div style={{ marginTop:".6rem", padding:".6rem .85rem", background:"var(--red-l)", border:"1px solid #fecaca", borderRadius:"var(--radius-sm)", fontSize:".8rem", color:"var(--red)" }}>Let op: {csvError}</div>}
                  </div>
                )}

                {(importStep === "processing" || importStep === "ai_processing") && (
                  <div style={{ textAlign:"center", padding:"2rem", color:"var(--text2)" }}>
                    <div style={{ fontSize:".9rem", fontWeight:500 }}>{aiMsg || "Bezig..."}</div>
                    <div style={{ marginTop:".75rem", height:4, background:"var(--border)", borderRadius:999, overflow:"hidden" }}>
                      <div style={{ height:"100%", background:"var(--dirk)", borderRadius:999, width:"40%" }}/>
                    </div>
                  </div>
                )}

                {importStep === "triage" && (
                  <div>
                    <div style={{ marginBottom:".85rem" }}>
                      <div style={{ fontSize:".88rem", fontWeight:600, marginBottom:".25rem" }}>{triageRows.length} transacties vragen een beslissing</div>
                      <div style={{ fontSize:".75rem", color:"var(--text3)" }}>Kies per transactie wat je wil doen. Gewone uitgaven worden daarna door AI gecategoriseerd.</div>
                    </div>
                    {triageRows.map(function(r, i) {
                      var info = TX_INFO[r.txClass] || TX_INFO.uitgave;
                      return (
                        <div key={r.id} style={{ border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", padding:".75rem .9rem", marginBottom:".5rem", background: r.triageDecision==="overslaan" ? "var(--surface2)" : "var(--surface)" }}>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:".5rem", marginBottom:".55rem" }}>
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontSize:".83rem", fontWeight:500, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.desc}</div>
                              <div style={{ display:"flex", gap:".4rem", marginTop:".2rem", alignItems:"center", flexWrap:"wrap" }}>
                                <span style={{ fontSize:".68rem", color:"var(--text3)" }}>{r.date}</span>
                                <span className="badge" style={{ color:"var(--text2)", background:"var(--surface2)", border:"1px solid var(--border)" }}>{info.label}</span>
                                <span style={{ fontSize:".68rem", color:"var(--text3)", fontStyle:"italic" }}>{info.hint}</span>
                              </div>
                            </div>
                            <span style={{ fontWeight:700, color:"var(--red)", fontSize:".88rem", flexShrink:0 }}>{fmt(r.amount)}</span>
                          </div>
                          <div style={{ display:"flex", gap:".4rem", flexWrap:"wrap", alignItems:"center" }}>
                            {[["overslaan","Overslaan","var(--text3)","var(--surface2)","var(--border2)"],["categoriseren","AI categoriseert","var(--dirk)","var(--dirk-l)","var(--dirk-b)"],["handmatig","Handmatig kiezen","var(--violet)","var(--violet-l)","var(--violet-b)"]].map(function(arr) {
                              var val=arr[0], label=arr[1], col=arr[2], bg=arr[3], brd=arr[4];
                              var active = r.triageDecision === val;
                              return (
                                <button key={val}
                                  onClick={function(){ setTriageRows(function(ts){ return ts.map(function(x,j){ return j===i ? Object.assign({},x,{triageDecision:val}) : x; }); }); }}
                                  style={{ padding:".28rem .65rem", borderRadius:6, border:"1.5px solid", borderColor: active ? col : brd, background: active ? bg : "var(--surface)", color: active ? col : "var(--text3)", cursor:"pointer", fontSize:".76rem", fontWeight: active ? 600 : 400, fontFamily:"inherit" }}>
                                  {label}
                                </button>
                              );
                            })}
                            {r.triageDecision === "handmatig" && (
                              <select value={r.assignedId}
                                onChange={function(e){ var v=e.target.value; setTriageRows(function(ts){ return ts.map(function(x,j){ return j===i ? Object.assign({},x,{assignedId:v}) : x; }); }); }}
                                style={{ border:"1px solid var(--border2)", borderRadius:6, padding:".28rem .4rem", fontSize:".76rem", fontFamily:"inherit", background:"var(--surface)", marginLeft:"auto" }}>
                                <option value="__onbekend__">Kies post...</option>
                                {acctPosts.map(function(p){ return <option key={p.id} value={p.id}>{p.label}</option>; })}
                              </select>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div style={{ display:"flex", gap:".6rem", marginTop:".75rem" }}>
                      <button style={ghostBtn} onClick={resetImport}>Annuleren</button>
                      <button style={Object.assign({},primaryBtn,{flex:1})} onClick={applyTriage}>Doorgaan - AI categoriseert de rest</button>
                    </div>
                  </div>
                )}

                {importStep === "preview" && (
                  <div>
                    <div style={{ fontSize:".84rem", fontWeight:500, marginBottom:".75rem" }}>{importRows.filter(function(r){ return r.include!==false; }).length} transacties herkend</div>
                    <div style={{ border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", overflow:"hidden", marginBottom:".85rem" }}>
                      {Object.entries(importSummary).concat(
                        importRows.filter(function(r){ return r.include===false; }).reduce(function(acc, r) {
                          if (!importSummary[r.assignedId] && !acc.find(function(x){ return x[0]===r.assignedId; })) acc.push([r.assignedId, 0]);
                          return acc;
                        }, [])
                      ).map(function(pair) {
                        var pid=pair[0], total=pair[1];
                        var post = posts.find(function(p){ return p.id===pid; });
                        var over = post && total > post.planned;
                        var txForPost = importRows.filter(function(r){ return r.assignedId===pid; });
                        var isOpen = !!expandedPosts[pid];
                        return (
                          <div key={pid} style={{ borderBottom:"1px solid var(--border)" }}>
                            <div onClick={function(){ setExpandedPosts(function(ep){ return Object.assign({},ep,{[pid]:!ep[pid]}); }); }}
                              style={{ display:"grid", gridTemplateColumns:"20px 1fr 80px 90px", padding:".65rem .85rem", alignItems:"center", cursor:"pointer", background: isOpen ? "var(--dirk-l)" : "var(--surface)" }}
                              onMouseEnter={function(e){ if(!isOpen) e.currentTarget.style.background="var(--surface2)"; }}
                              onMouseLeave={function(e){ if(!isOpen) e.currentTarget.style.background="var(--surface)"; }}>
                              <span style={{ fontSize:".65rem", color:"var(--text3)" }}>{isOpen ? "▾" : "▸"}</span>
                              <div style={{ minWidth:0 }}>
                                <span style={{ fontSize:".84rem", fontWeight:500 }}>{post ? post.label : pid === "__overige__" ? "Overige (eenmalig)" : pid}</span>
                                {over && <span className="badge" style={{ marginLeft:6, color:"var(--red)", background:"var(--red-l)", border:"1px solid #fecaca", fontSize:".62rem" }}>OVER</span>}
                              </div>
                              <span style={{ fontSize:".78rem", color:"var(--text3)", textAlign:"right" }}>{post ? fmt(post.planned) : "-"}</span>
                              <span style={{ fontSize:".84rem", fontWeight:600, color: over ? "var(--red)" : "var(--text)", textAlign:"right" }}>{fmt(total)}</span>
                            </div>
                            {isOpen && (
                              <div style={{ background:"var(--surface2)", borderTop:"1px solid var(--border)" }}>
                                {txForPost.map(function(r) {
                                  var globalIdx = importRows.findIndex(function(x){ return x.id===r.id; });
                                  return (
                                    <div key={r.id} style={{ display:"flex", alignItems:"center", gap:".5rem", padding:".4rem .85rem .4rem 2.2rem", borderBottom:"1px solid var(--border)", opacity: r.include===false ? .45 : 1 }}>
                                      <input type="checkbox" checked={r.include!==false} onChange={function(e){ var v=e.target.checked; setImportRows(function(rs){ return rs.map(function(x,j){ return j===globalIdx?Object.assign({},x,{include:v}):x; }); }); }} style={{ accentColor:"var(--dirk)", flexShrink:0 }}/>
                                      <div style={{ flex:1, minWidth:0 }}>
                                        <div style={{ fontSize:".77rem", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                                          {r.desc}
                                          {r._fromMemory && <span className="badge" style={{ marginLeft:4, color:"var(--green)", background:"var(--green-l)", border:"1px solid var(--green-b)", fontSize:".6rem" }}>geleerd</span>}
                                          {r._fromAI && <span className="badge" style={{ marginLeft:4, color:"var(--violet)", background:"var(--violet-l)", border:"1px solid var(--violet-b)", fontSize:".6rem" }}>AI</span>}
                                        </div>
                                        <div style={{ fontSize:".65rem", color:"var(--text3)" }}>{r.date}</div>
                                      </div>
                                      <select value={r.assignedId} onChange={function(e){ var v=e.target.value; setImportRows(function(rs){ return rs.map(function(x,j){ return j===globalIdx?Object.assign({},x,{assignedId:v}):x; }); }); }}
                                        style={{ border:"1px solid var(--border2)", borderRadius:6, padding:".25rem .35rem", fontSize:".7rem", fontFamily:"inherit", background:"var(--surface)", maxWidth:120 }}>
                                        {acctPosts.map(function(p){ return <option key={p.id} value={p.id}>{p.label}</option>; })}
                                        <option value="__overige__">Overige (eenmalig)</option>
                                        <option value="__onbekend__">Niet toewijzen</option>
                                      </select>
                                      <span style={{ color:"var(--red)", fontSize:".78rem", fontWeight:500, flexShrink:0 }}>-{fmt(r.amount)}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {(function() {
                        var includedRows = importRows.filter(function(r){ return r.include !== false; });
                        var totalIn   = includedRows.reduce(function(s,r){ return s+r.amount; }, 0);
                        var totalCat  = includedRows.filter(function(r){ return r.assignedId !== "__onbekend__"; }).reduce(function(s,r){ return s+r.amount; }, 0);
                        var totalUnkn = includedRows.filter(function(r){ return r.assignedId === "__onbekend__"; }).reduce(function(s,r){ return s+r.amount; }, 0);
                        return (
                          <div style={{ display:"grid", gridTemplateColumns:"1fr 80px 90px", padding:".6rem .85rem", background:"var(--surface2)", fontSize:".78rem", borderTop:"2px solid var(--border)" }}>
                            <span style={{ color:"var(--text2)" }}>Totaal</span>
                            <span style={{ textAlign:"right", color:"var(--text2)" }}>{fmt(totalCat)}</span>
                            <span style={{ textAlign:"right", fontWeight:700 }}>{fmt(totalIn)}</span>
                            {totalUnkn > 0 && <>
                              <span style={{ color:"var(--amber)", marginTop:2 }}>Niet ingedeeld</span>
                              <span/>
                              <span style={{ textAlign:"right", color:"var(--amber)", fontWeight:600 }}>-{fmt(totalUnkn)}</span>
                            </>}
                          </div>
                        );
                      })()}
                    </div>
                    {(function() {
                      var unknown = importRows.filter(function(r){ return r.include !== false && r.assignedId === "__onbekend__"; });
                      if (!unknown.length) return null;
                      var unknownTotal = unknown.reduce(function(s,r){ return s+r.amount; }, 0);
                      return (
                        <div style={{ marginBottom:".85rem", border:"1px solid var(--amber-b)", borderRadius:"var(--radius-sm)", background:"var(--amber-l)" }}>
                          <div style={{ padding:".5rem .85rem", borderBottom:"1px solid var(--amber-b)", fontSize:".78rem", fontWeight:600, color:"var(--amber)", display:"flex", justifyContent:"space-between" }}>
                            <span>{unknown.length} transactie{unknown.length > 1 ? "s" : ""} niet ingedeeld</span>
                            <span>{fmt(unknownTotal)}</span>
                          </div>
                          {unknown.map(function(r) {
                            var globalIdx = importRows.findIndex(function(x){ return x.id===r.id; });
                            return (
                              <div key={r.id} style={{ display:"flex", alignItems:"center", gap:".5rem", padding:".45rem .85rem", borderBottom:"1px solid var(--amber-b)" }}>
                                <div style={{ flex:1, minWidth:0 }}>
                                  <div style={{ fontSize:".79rem", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.desc}</div>
                                  <div style={{ fontSize:".65rem", color:"var(--amber)" }}>{r.date}</div>
                                </div>
                                <select value={r.assignedId}
                                  onChange={function(e){ var v=e.target.value; setImportRows(function(rs){ return rs.map(function(x,j){ return j===globalIdx?Object.assign({},x,{assignedId:v}):x; }); }); }}
                                  style={{ border:"1px solid var(--amber-b)", borderRadius:6, padding:".28rem .4rem", fontSize:".72rem", fontFamily:"inherit", background:"var(--surface)", color:"var(--text)", maxWidth:130 }}>
                                  <option value="__onbekend__">Kies post...</option>
                                  <option value="__overige__">Overige (eenmalig)</option>
                                  {acctPosts.map(function(p){ return <option key={p.id} value={p.id}>{p.label}</option>; })}
                                </select>
                                <span style={{ color:"var(--red)", fontSize:".78rem", fontWeight:500, flexShrink:0 }}>-{fmt(r.amount)}</span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                    <div style={{ display:"flex", gap:".6rem" }}>
                      <button style={ghostBtn} onClick={resetImport}>Annuleren</button>
                      <button style={Object.assign({},primaryBtn,{flex:1})} onClick={applyImport}>Verwerk {importRows.filter(function(r){ return r.include!==false; }).length} transacties</button>
                    </div>
                  </div>
                )}

                {importStep === "done" && (
                  <div style={{ textAlign:"center", padding:"1.5rem", color:"var(--green)" }}>
                    <div style={{ fontSize:"2rem" }}>V</div>
                    <div style={{ fontSize:".9rem", fontWeight:600, marginTop:".35rem" }}>Verwerkt!</div>
                  </div>
                )}
              </Card>

              {/* Manual check */}
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".6rem" }}>
                <div style={{ fontSize:".82rem", fontWeight:600, color:"var(--text2)" }}>Handmatig invullen of corrigeren</div>
                {clearConfirm
                  ? <div style={{ display:"flex", gap:".4rem" }}>
                      <span style={{ fontSize:".78rem", color:"var(--text3)" }}>Zeker?</span>
                      <button style={ghostBtn} onClick={function(){ setClearConfirm(false); }}>Nee</button>
                      <button style={Object.assign({},ghostBtn,{color:"var(--red)"})} onClick={function(){ saveMonthData(Object.assign({},monthData,{actuals:{},txByPost:{},spaarEind:null,belegActueel:null,kinderopvangActueel:null})); setClearConfirm(false); setOpenTxPost(null); }}>Ja, legen</button>
                    </div>
                  : <button style={ghostBtn} onClick={function(){ setClearConfirm(true); }}>Alles legen</button>
                }
              </div>
              <div className="check-head" style={{ padding:"0 .5rem", marginBottom:".3rem" }}>
                {["","Gepland","Werkelijk","Verschil"].map(function(h,i){ return <div key={i} className={i===3?"diff-col":""} style={Object.assign({},colHead,{textAlign:i===0?"left":"right"})}>{h.toUpperCase()}</div>; })}
              </div>

              {groups.map(function(group) {
                var gPosts  = posts.filter(function(p){ return p.group===group.id; });
                var totPlan = gPosts.reduce(function(s,p){ return s+(p.planned||0); }, 0);
                var totAct  = gPosts.reduce(function(s,p){ var a=actuals[p.id]; return s+(a!==null&&a!==undefined?a:p.planned||0); }, 0);
                return (
                  <Card key={group.id} className="card-pad" style={{ padding:"1rem 1.1rem" }}>
                    <div className="check-row" style={{ padding:".35rem .4rem", marginBottom:".35rem" }}>
                      <span style={{ fontWeight:600, fontSize:".88rem" }}>{group.label}</span>
                      <span style={{ textAlign:"right", fontSize:".84rem", color:"var(--text2)", fontWeight:500 }}>{fmt(totPlan)}</span>
                      <span style={{ textAlign:"right", fontSize:".84rem", fontWeight:600 }}>{fmt(totAct)}</span>
                      <div className="diff-col" style={{ display:"flex", justifyContent:"flex-end" }}><DiffBadge planned={totPlan} actual={totAct}/></div>
                    </div>
                    <div style={{ borderTop:"1px solid var(--border)", marginBottom:".35rem" }}/>
                    {gPosts.map(function(post) {
                      var act = actuals[post.id];
                      var txList = txByPost[post.id] || [];
                      var txOpen = openTxPost === post.id;
                      return (
                        <div key={post.id}>
                          <div className="check-row row-hover" style={{ padding:".3rem .4rem" }}>
                            <span style={{ fontSize:".82rem", color:"var(--text2)" }}>{post.label}</span>
                            <span style={{ textAlign:"right", fontSize:".8rem", color:"var(--text3)" }}>{fmt(post.planned)}</span>
                            <div style={{ display:"flex", justifyContent:"flex-end" }}>
                              <DecInput value={act} onCommit={function(v){ setActual(post.id,v); }} placeholder={String((post.planned||0).toFixed(0))} style={inpRight}/>
                            </div>
                            <div className="diff-col" style={{ display:"flex", justifyContent:"flex-end", cursor: txList.length ? "pointer" : "default" }}
                              onClick={function(){ if (txList.length) setOpenTxPost(txOpen ? null : post.id); }}
                              title={txList.length ? "Klik voor transacties" : ""}>
                              <DiffBadge planned={post.planned} actual={act}/>
                            </div>
                          </div>
                          {txOpen && (
                            <div style={{ background:"var(--surface2)", borderRadius:"var(--radius-sm)", padding:".35rem .5rem .35rem 1rem", marginBottom:".15rem" }}>
                              {txList.map(function(tx, i) {
                                return (
                                  <div key={i} style={{ display:"flex", gap:".5rem", fontSize:".72rem", padding:".15rem 0", color:"var(--text2)", alignItems:"baseline" }}>
                                    <span style={{ color:"var(--text3)", flexShrink:0 }}>{tx.date}</span>
                                    <span style={{ flex:1, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{tx.desc}</span>
                                    <span style={{ fontWeight:500, flexShrink:0 }}>-{fmt(tx.amount)}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </Card>
                );
              })}

              <Card className="card-pad" style={{ padding:"1rem 1.1rem" }}>
                <div className="check-row" style={{ padding:".35rem .4rem" }}>
                  <span style={{ fontWeight:600, fontSize:".88rem" }}>Eindsaldo spaargeld</span>
                  <span style={{ textAlign:"right", fontSize:".8rem", color:"var(--text3)" }}>{effectiveSpaarBegin != null ? fmt(effectiveSpaarBegin + totSpaarOnly + kinderopvangPlan) : "—"}</span>
                  <div style={{ display:"flex", justifyContent:"flex-end" }}>
                    <DecInput
                      value={monthData.spaarEind != null ? monthData.spaarEind : null}
                      onCommit={function(v){ saveMonthData(Object.assign({}, monthData, { spaarEind: v })); }}
                      placeholder={effectiveSpaarBegin != null ? String(Math.round(effectiveSpaarBegin + totSpaarOnly + kinderopvangPlan)) : "Voer eindsaldo in"}
                      style={inpRight}
                    />
                  </div>
                  <div className="diff-col" style={{ display:"flex", justifyContent:"flex-end" }}><DiffBadge planned={totSpaarOnly + kinderopvangPlan} actual={werkelijkGespaard} invert/></div>
                </div>
              </Card>

              <Card style={{ background:"var(--text)", border:"none", padding:"1rem 1.25rem" }}>
                {(function() {
                  var allPlan = posts.reduce(function(s,p){ return s+(p.planned||0); }, 0);
                  var allAct  = posts.reduce(function(s,p){ var a=actuals[p.id]; return s+(a!==null&&a!==undefined?a:p.planned||0); }, 0);
                  var diff    = allAct - allPlan;
                  var pos     = diff > 0;
                  return (
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 88px 96px 80px", gap:"0 .5rem", alignItems:"center" }}>
                      <span style={{ fontWeight:700, fontSize:".95rem", color:"var(--bg)" }}>Totaal uitgegaan</span>
                      <span style={{ textAlign:"right", fontSize:".88rem", color:"var(--text3)", fontWeight:500 }}>{fmt(allPlan)}</span>
                      <span style={{ textAlign:"right", fontSize:".95rem", fontWeight:700, color:"var(--bg)" }}>{fmt(allAct)}</span>
                      <div style={{ display:"flex", justifyContent:"flex-end" }}>
                        <span className="badge" style={{ color: pos?"var(--red)":"var(--green)", background: pos?"var(--red-l)":"var(--green-l)", border: "1px solid "+(pos?"var(--red-b)":"var(--green-b)"), fontSize:".8rem", fontWeight:700 }}>
                          {Math.abs(diff)<0.01 ? "ok" : _privacy.mode ? "•••" : (pos?"+":"-")+fmt(Math.abs(diff))}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </Card>

              {monthData.closed ? (
                <div style={{ textAlign:"center", marginTop:"1.25rem", padding:".75rem 1rem", background:"var(--green-l)", border:"1px solid var(--green-b)", borderRadius:"var(--radius-sm)" }}>
                  <span style={{ fontSize:".84rem", color:"var(--green)", fontWeight:600 }}>Maand afgesloten</span>
                </div>
              ) : (
                <div style={{ textAlign:"center", marginTop:"1.25rem" }}>
                  <button onClick={closeCurrentMonth} style={{ background:"var(--green)", border:"none", borderRadius:"var(--radius-sm)", padding:".55rem 1.5rem", fontSize:".84rem", color:"var(--bg)", cursor:"pointer", fontWeight:600, fontFamily:"inherit" }}>
                    Maand afsluiten
                  </button>
                  <div style={{ fontSize:".72rem", color:"var(--text3)", marginTop:".4rem" }}>Volgende maand zie je een terugblik op de afwijkingen</div>
                </div>
              )}

              {/* Rules editor */}
              <Card style={{ marginTop:"1.25rem", padding:"1rem 1.1rem" }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", cursor:"pointer" }} onClick={function(){ setRulesOpen(function(o){ if (o) { setRulesDraft(null); setRulesErr(""); } return !o; }); }}>
                  <span style={{ fontSize:".84rem", fontWeight:600 }}>Herkenninsregels</span>
                  <span style={{ fontSize:".75rem", color:"var(--text3)" }}>{rulesOpen ? "Verbergen" : "Bewerken"}</span>
                </div>
                {rulesOpen && (
                  <div style={{ marginTop:".75rem" }}>
                    <div style={{ fontSize:".72rem", color:"var(--text3)", marginBottom:".5rem" }}>Elk object heeft <code>w</code> (zoekwoorden) en <code>id</code> (post-ID). Wijzigingen worden opgeslagen.</div>
                    <textarea
                      style={{ width:"100%", minHeight:"180px", fontFamily:"monospace", fontSize:".72rem", border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", padding:".5rem", background:"var(--surface)", color:"var(--text)", resize:"vertical", boxSizing:"border-box" }}
                      value={rulesDraft !== null ? rulesDraft : JSON.stringify(data.rules || KW, null, 2)}
                      onChange={function(e){ setRulesDraft(e.target.value); setRulesErr(""); }}
                    />
                    {rulesErr && <div style={{ fontSize:".72rem", color:"var(--red)", marginTop:".25rem" }}>{rulesErr}</div>}
                    {rulesDraft !== null && (
                      <div style={{ display:"flex", gap:".5rem", marginTop:".5rem" }}>
                        <button style={ghostBtn} onClick={function(){ setRulesDraft(null); setRulesErr(""); }}>Annuleren</button>
                        <button style={Object.assign({},primaryBtn,{flex:1})} onClick={function(){
                          try {
                            var parsed = JSON.parse(rulesDraft);
                            if (!Array.isArray(parsed)) throw new Error("Moet een array zijn");
                            for (var i=0; i<parsed.length; i++) {
                              if (!Array.isArray(parsed[i].w) || typeof parsed[i].id !== "string") throw new Error("Item "+i+": w (array) en id (string) vereist");
                            }
                            setData(function(d){ return Object.assign({},d,{rules:parsed}); });
                            setRulesDraft(null); setRulesErr("");
                          } catch(ex) { setRulesErr("Ongeldige JSON: " + ex.message); }
                        }}>Opslaan</button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          )}

        </div>
      </div>
    </>
  );
}
