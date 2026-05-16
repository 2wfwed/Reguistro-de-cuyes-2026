import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const db = {
  async load(key, def) { try { const r = await window.storage?.get(key); if (r?.value) return JSON.parse(r.value); } catch {} return def; },
  async save(key, v)   { try { await window.storage?.set(key, JSON.stringify(v)); } catch {} }
};

// ── Constantes del formulario ──
const ESTADOS    = ["RECIDENTE","NACIDO","PARTO","DESTETE","RECRIA","ENGORDE","REPRODUCTOR","NUEVO REPRODUCTOR","MORTALIDAD","VENTA","TRATAMIENTO","ABORTO"];
const RAZAS      = ["PERU","INTI","ANDINA"];
const ENFERMEDADES = ["Neumonía","Sarna (ácaros)","Parásitos intestinales","Salmonelosis","Maloclusión dental","Escorbuto (def. vitamina C)","Coccidiosis","Tiña (hongo dermatofítico)"];
const COMPRADORES  = ["JUAN","PEDRO","ANDRES","ANDREA","OTRO"];
const JAULAS = Array.from({length:20}, (_,i) => `J${String(i+1).padStart(3,"0")}`);
const MADRES = [...Array.from({length:19}, (_,i) => `HA${String(i+1).padStart(3,"0")}`), ...Array.from({length:17}, (_,i) => `HB${String(i+1).padStart(3,"0")}`)];
const PADRES = Array.from({length:37}, (_,i) => `M${String(i+1).padStart(3,"0")}`);

// Tabla alimentación (del formulario Excel)
const TABLA_ALM = {
  "NACIDO":            { tipo:"Inicio",        cat:"LACTANTE",    dias:"0-14",  consumo:5,  agua:50  },
  "DESTETE":           { tipo:"Inicio",        cat:"LACTANTE",    dias:"0-14",  consumo:5,  agua:50  },
  "RECRIA":            { tipo:"Crecimiento",   cat:"RECRIA",      dias:"15-45", consumo:20, agua:75  },
  "ENGORDE":           { tipo:"Acabado",       cat:"ENGORDE",     dias:"46-85", consumo:55, agua:100 },
  "REPRODUCTOR":       { tipo:"Reproductores", cat:"REPRODUCTOR", dias:"90>",   consumo:76, agua:180 },
  "NUEVO REPRODUCTOR": { tipo:"Reproductores", cat:"REPRODUCTOR", dias:"90>",   consumo:76, agua:180 },
  "PARTO":             { tipo:"Reproductores", cat:"REPRODUCTOR", dias:"90>",   consumo:76, agua:180 },
};

// Colores por estado (refleja los colores del Excel)
const EC = {
  "RECIDENTE":         { bg:"#bfdbfe", c:"#1e3a8a", dot:"#3b82f6" },
  "NACIDO":            { bg:"#bbf7d0", c:"#14532d", dot:"#22c55e" },
  "PARTO":             { bg:"#fed7aa", c:"#7c2d12", dot:"#f97316" },
  "DESTETE":           { bg:"#fef08a", c:"#713f12", dot:"#eab308" },
  "RECRIA":            { bg:"#ddd6fe", c:"#4c1d95", dot:"#8b5cf6" },
  "ENGORDE":           { bg:"#a7f3d0", c:"#064e3b", dot:"#10b981" },
  "REPRODUCTOR":       { bg:"#fbcfe8", c:"#831843", dot:"#ec4899" },
  "NUEVO REPRODUCTOR": { bg:"#c7d2fe", c:"#312e81", dot:"#6366f1" },
  "MORTALIDAD":        { bg:"#fecaca", c:"#7f1d1d", dot:"#ef4444" },
  "VENTA":             { bg:"#e5e7eb", c:"#374151", dot:"#9ca3af" },
  "TRATAMIENTO":       { bg:"#ffedd5", c:"#7c2d12", dot:"#f97316" },
  "ABORTO":            { bg:"#fee2e2", c:"#991b1b", dot:"#f87171" },
};

const D_CUYES = [
  {id:"c1",item:"A0001",fecha:"2024-10-20",estado:"REPRODUCTOR",fechaNac:"2024-01-15",idCuy:"CUY-001",sexo:"MACHO",raza:"PERU",madre:"HA001",padre:"M001",jaula:"J001",pesoNacer:120,pesoParto:0,nCrias:0,pesoDestete:0,pesoRecria:0,pesoEngorde:0,pesoReproductor:1200,nuevoReproductor:0,mortalidad:"",ventaPrecio:"",comprador:"JUAN",tratamiento:"",aborto:"",comentario:"Reproductor principal"},
  {id:"c2",item:"A0002",fecha:"2024-10-29",estado:"PARTO",fechaNac:"2024-02-20",idCuy:"CUY-002",sexo:"HEMBRA",raza:"INTI",madre:"HA002",padre:"M002",jaula:"J002",pesoNacer:110,pesoParto:900,nCrias:1,pesoDestete:0,pesoRecria:0,pesoEngorde:0,pesoReproductor:0,nuevoReproductor:0,mortalidad:"",ventaPrecio:"",comprador:"PEDRO",tratamiento:"",aborto:"",comentario:""},
  {id:"c3",item:"A0003",fecha:"2024-11-10",estado:"RECRIA",fechaNac:"2024-03-10",idCuy:"CUY-003",sexo:"HEMBRA",raza:"ANDINA",madre:"HA003",padre:"M003",jaula:"J003",pesoNacer:115,pesoParto:0,nCrias:2,pesoDestete:350,pesoRecria:580,pesoEngorde:0,pesoReproductor:0,nuevoReproductor:0,mortalidad:"",ventaPrecio:"",comprador:"ANDRES",tratamiento:"",aborto:"",comentario:""},
  {id:"c4",item:"A0004",fecha:"2024-11-20",estado:"ENGORDE",fechaNac:"2024-04-05",idCuy:"CUY-004",sexo:"MACHO",raza:"PERU",madre:"HA004",padre:"M004",jaula:"J004",pesoNacer:125,pesoParto:0,nCrias:3,pesoDestete:380,pesoRecria:620,pesoEngorde:1100,pesoReproductor:0,nuevoReproductor:0,mortalidad:"",ventaPrecio:"",comprador:"ANDREA",tratamiento:"",aborto:"",comentario:""},
  {id:"c5",item:"A0005",fecha:"2024-12-05",estado:"NACIDO",fechaNac:"2024-12-01",idCuy:"CUY-005",sexo:"HEMBRA",raza:"PERU",madre:"HA005",padre:"M005",jaula:"J005",pesoNacer:108,pesoParto:0,nCrias:0,pesoDestete:0,pesoRecria:0,pesoEngorde:0,pesoReproductor:0,nuevoReproductor:0,mortalidad:"",ventaPrecio:"",comprador:"",tratamiento:"",aborto:"",comentario:"Recién nacida"},
  {id:"c6",item:"A0006",fecha:"2024-12-18",estado:"DESTETE",fechaNac:"2024-11-05",idCuy:"CUY-006",sexo:"MACHO",raza:"INTI",madre:"HA006",padre:"M006",jaula:"J006",pesoNacer:112,pesoParto:0,nCrias:5,pesoDestete:320,pesoRecria:0,pesoEngorde:0,pesoReproductor:0,nuevoReproductor:0,mortalidad:"",ventaPrecio:"",comprador:"",tratamiento:"Coccidiosis",aborto:"",comentario:"En tratamiento"},
  {id:"c7",item:"A0007",fecha:"2024-12-25",estado:"MORTALIDAD",fechaNac:"2024-10-12",idCuy:"CUY-007",sexo:"HEMBRA",raza:"ANDINA",madre:"HA007",padre:"M007",jaula:"J007",pesoNacer:100,pesoParto:0,nCrias:6,pesoDestete:0,pesoRecria:0,pesoEngorde:0,pesoReproductor:0,nuevoReproductor:0,mortalidad:"Neumonía",ventaPrecio:"",comprador:"",tratamiento:"",aborto:"",comentario:""},
  {id:"c8",item:"A0008",fecha:"2024-12-28",estado:"VENTA",fechaNac:"2024-08-15",idCuy:"CUY-008",sexo:"MACHO",raza:"PERU",madre:"HA008",padre:"M008",jaula:"J008",pesoNacer:118,pesoParto:0,nCrias:7,pesoDestete:390,pesoRecria:680,pesoEngorde:1350,pesoReproductor:0,nuevoReproductor:0,mortalidad:"",ventaPrecio:"35.00",comprador:"JUAN",tratamiento:"",aborto:"",comentario:"Precio de mercado"},
];

// Helpers
const calcEdad = f => { if (!f) return "-"; const d = Math.floor((Date.now()-new Date(f))/86400000); return d >= 0 ? d : "-"; };
const nextItem  = arr => { const ns = arr.map(c => parseInt(c.item?.replace("A","")||0)); return `A${String(Math.max(0,...ns)+1).padStart(4,"0")}`; };
const getAlm    = e => TABLA_ALM[e] || null;
const today     = () => new Date().toISOString().split("T")[0];

// Estilos
const inp = { width:"100%", border:"1px solid #d1d5db", borderRadius:6, padding:"5px 8px", fontSize:11, outline:"none", fontFamily:"system-ui", boxSizing:"border-box", background:"white" };
const bstyle = (bg="#15803d",co="white",ex={}) => ({ background:bg, color:co, border:"none", borderRadius:8, padding:"8px 14px", fontWeight:600, cursor:"pointer", fontSize:12, fontFamily:"system-ui", ...ex });
const card = (ex={}) => ({ background:"white", borderRadius:12, boxShadow:"0 1px 4px rgba(0,0,0,0.08)", ...ex });

const Badge = ({ estado }) => { const e = EC[estado]||{ bg:"#f3f4f6", c:"#374151" }; return <span style={{ background:e.bg, color:e.c, borderRadius:20, padding:"2px 8px", fontSize:10, fontWeight:700, whiteSpace:"nowrap" }}>{estado}</span>; };
const KPI   = ({ l, v, ic, c, unit="" }) => (
  <div style={{ ...card(), padding:"11px 10px", borderLeft:`4px solid ${c}` }}>
    <div style={{ fontSize:15, marginBottom:2 }}>{ic}</div>
    <div style={{ fontSize:20, fontWeight:800, color:c, lineHeight:1 }}>{v}{unit}</div>
    <div style={{ fontSize:9, color:"#6b7280", marginTop:3, textTransform:"uppercase" }}>{l}</div>
  </div>
);

export default function App() {
  const [view,    setView]    = useState("dash");
  const [dashTab, setDashTab] = useState("general");
  const [cuyes,   setCuyes]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(null);
  const [editId,  setEditId]  = useState(null);
  const [form,    setForm]    = useState({});
  const [cfMsg,   setCfMsg]   = useState("");
  const [cfFn,    setCfFn]    = useState(null);
  const [search,  setSearch]  = useState("");
  const [fEst,    setFEst]    = useState("");
  const [fRaza,   setFRaza]   = useState("");
  const [sync,    setSync]    = useState("ok");

  useEffect(() => {
    (async () => { const c = await db.load("ct6:cuyes", D_CUYES); setCuyes(c); setLoading(false); })();
  }, []);

  const saveCuyes = useCallback(async arr => { setCuyes(arr); setSync("saving"); await db.save("ct6:cuyes", arr); setSync("ok"); }, []);

  // Métricas
  const byEst  = e => cuyes.filter(c => c.estado === e);
  const repM   = cuyes.filter(c => ["REPRODUCTOR","NUEVO REPRODUCTOR"].includes(c.estado) && c.sexo === "MACHO");
  const repH   = cuyes.filter(c => ["REPRODUCTOR","NUEVO REPRODUCTOR","PARTO"].includes(c.estado) && c.sexo === "HEMBRA");
  const lact   = cuyes.filter(c => ["NACIDO","DESTETE"].includes(c.estado));
  const recria = byEst("RECRIA");
  const engorde = byEst("ENGORDE");
  const machos  = cuyes.filter(c => c.sexo === "MACHO").length;
  const hembras = cuyes.filter(c => c.sexo === "HEMBRA").length;
  const byEstad = ESTADOS.map(e => ({ name:e, value:cuyes.filter(c=>c.estado===e).length })).filter(e=>e.value>0);
  const byRaza  = RAZAS.map(r => ({ name:r, v:cuyes.filter(c=>c.raza===r).length }));
  const alertas = [
    ...byEst("MORTALIDAD").map(c  => ({ tipo:"danger", msg:`Mortalidad: ${c.item} — ${c.mortalidad||"sin causa"}` })),
    ...byEst("TRATAMIENTO").map(c => ({ tipo:"warn",   msg:`Tratamiento: ${c.item} — ${c.tratamiento||"sin detalle"}` })),
    ...byEst("PARTO").map(c       => ({ tipo:"info",   msg:`Parto: ${c.item} en jaula ${c.jaula} · ${c.nCrias||0} crías` })),
    ...byEst("ABORTO").map(c      => ({ tipo:"warn",   msg:`Aborto: ${c.item} en jaula ${c.jaula}` })),
  ];

  const filtered = cuyes.filter(c =>
    (!search || [c.item,c.idCuy,c.raza,c.jaula,c.madre,c.padre,c.comprador].some(v => String(v||"").toLowerCase().includes(search.toLowerCase()))) &&
    (!fEst  || c.estado === fEst) && (!fRaza || c.raza === fRaza)
  );

  // CRUD
  const openAdd  = () => { setForm({ item:nextItem(cuyes), fecha:today(), estado:"RECIDENTE", fechaNac:"", idCuy:"", sexo:"MACHO", raza:"PERU", madre:"HA001", padre:"M001", jaula:"J001", pesoNacer:"", pesoParto:"", nCrias:"", pesoDestete:"", pesoRecria:"", pesoEngorde:"", pesoReproductor:"", nuevoReproductor:"", mortalidad:"", ventaPrecio:"", comprador:"", tratamiento:"", aborto:"", comentario:"" }); setEditId(null); setModal("cuy"); };
  const openEdit = c => { setForm({...c}); setEditId(c.id); setModal("cuy"); };
  const saveCuy  = async () => { if (!form.item) return; const r = {...form, id:editId||"c"+Date.now()}; await saveCuyes(editId ? cuyes.map(c=>c.id===editId?r:c) : [...cuyes,r]); setModal(null); };
  const askDel   = (msg,fn) => { setCfMsg(msg); setCfFn(()=>fn); setModal("confirm"); };
  const delCuy   = async id => { await saveCuyes(cuyes.filter(c=>c.id!==id)); setModal(null); };

  const exportCSV = () => {
    const H = "Item,Fecha,Estado,FechaNac,Edad(d),IDCuy,Sexo,Raza,Madre,Padre,Jaula,PesoNacer(g),PesoParto(g),NCrias,PesoDestete(g),PesoRecria(g),PesoEngorde(g),PesoReproductor(g),NuevoReproductor(g),Mortalidad,Venta(S/),Comprador,Tratamiento,Aborto,Comentario";
    const R = cuyes.map(c=>[c.item,c.fecha,c.estado,c.fechaNac,calcEdad(c.fechaNac),c.idCuy,c.sexo,c.raza,c.madre,c.padre,c.jaula,c.pesoNacer||0,c.pesoParto||0,c.nCrias||0,c.pesoDestete||0,c.pesoRecria||0,c.pesoEngorde||0,c.pesoReproductor||0,c.nuevoReproductor||0,c.mortalidad,c.ventaPrecio,c.comprador,c.tratamiento,c.aborto,(c.comentario||"").replace(/,/g,";")].join(","));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([[H,...R].join("\n")],{type:"text/csv"})); a.download="cuytech.csv"; a.click();
  };

  const NAV = [
    { id:"dash",    label:"Dashboard", icon:"📊" },
    { id:"cuyes",   label:"Registro",  icon:"📋" },
    { id:"alertas", label:"Alertas",   icon:"🔔", badge:alertas.length },
    { id:"rep",     label:"Reportes",  icon:"📈" },
  ];
  const DASH_TABS = [
    { id:"general", label:"General",         icon:"📊", cnt:null },
    { id:"repM",    label:"Reproductores ♂", icon:"♂️", cnt:repM.length },
    { id:"repH",    label:"Reproductoras ♀", icon:"♀️", cnt:repH.length },
    { id:"lact",    label:"Lactantes",        icon:"🍼", cnt:lact.length },
    { id:"recria",  label:"Recría",           icon:"🌱", cnt:recria.length },
    { id:"engorde", label:"Engorde",          icon:"⚖️", cnt:engorde.length },
  ];

  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:700, background:"#f0fdf4", fontFamily:"system-ui", borderRadius:12 }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:52 }}>🌿</div>
        <p style={{ color:"#15803d", fontWeight:700, fontSize:16, margin:"8px 0 4px" }}>CuyTech Farm</p>
        <p style={{ color:"#6b7280", fontSize:13, margin:0 }}>Cargando registros… ☁️</p>
      </div>
    </div>
  );

  // ════════════ DASHBOARD GENERAL ════════════
  const ViewDashGeneral = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(100px,1fr))", gap:8 }}>
        {[
          { l:"Total",       v:cuyes.length,              ic:"🐾", c:"#15803d" },
          { l:"Machos",      v:machos,                    ic:"♂️", c:"#1d4ed8" },
          { l:"Hembras",     v:hembras,                   ic:"♀️", c:"#9d174d" },
          { l:"Partos",      v:byEst("PARTO").length,     ic:"🍼", c:"#f97316" },
          { l:"Recría",      v:recria.length,             ic:"🌱", c:"#7c3aed" },
          { l:"Engorde",     v:engorde.length,            ic:"⚖️", c:"#d97706" },
          { l:"Mortalidad",  v:byEst("MORTALIDAD").length,ic:"💀", c:"#dc2626" },
          { l:"Ventas",      v:byEst("VENTA").length,     ic:"🏷️", c:"#6b7280" },
          { l:"Tratamiento", v:byEst("TRATAMIENTO").length,ic:"💊",c:"#c2410c" },
          { l:"Alertas",     v:alertas.length,            ic:"⚠️", c:"#b45309" },
        ].map((s,i) => <KPI key={i} {...s}/>)}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:12 }}>
        <div style={{ ...card(), padding:14 }}>
          <p style={{ margin:"0 0 8px", fontSize:12, fontWeight:700 }}>🐾 Por Raza</p>
          <ResponsiveContainer width="100%" height={140}><BarChart data={byRaza} margin={{ left:-24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/><XAxis dataKey="name" tick={{ fontSize:9 }}/><YAxis tick={{ fontSize:9 }}/>
            <Tooltip/><Bar dataKey="v" fill="#15803d" radius={[4,4,0,0]} name="Cuyes"/>
          </BarChart></ResponsiveContainer>
        </div>
        <div style={{ ...card(), padding:14 }}>
          <p style={{ margin:"0 0 8px", fontSize:12, fontWeight:700 }}>📊 Por Estado</p>
          <ResponsiveContainer width="100%" height={140}><PieChart>
            <Pie data={byEstad} cx="50%" cy="50%" innerRadius={28} outerRadius={56} dataKey="value" label={({name,percent})=>`${name.slice(0,5)} ${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={8}>
              {byEstad.map((d,i) => <Cell key={i} fill={EC[d.name]?.dot||"#9ca3af"}/>)}
            </Pie><Tooltip/>
          </PieChart></ResponsiveContainer>
        </div>
        <div style={{ ...card(), padding:14 }}>
          <p style={{ margin:"0 0 8px", fontSize:12, fontWeight:700 }}>⚠️ Alertas</p>
          {alertas.length === 0
            ? <p style={{ color:"#6b7280", fontSize:12 }}>Sin alertas ✅</p>
            : alertas.slice(0,5).map((a,i) => { const s={danger:{bg:"#fef2f2",bd:"#fecaca",ic:"🔴"},warn:{bg:"#fffbeb",bd:"#fde68a",ic:"🟡"},info:{bg:"#eff6ff",bd:"#bfdbfe",ic:"🔵"}}[a.tipo]||{}; return <div key={i} style={{ background:s.bg, border:`1px solid ${s.bd}`, borderRadius:7, padding:"6px 9px", fontSize:10, marginBottom:5 }}>{s.ic} {a.msg}</div>; })}
        </div>
      </div>
      {/* Tabla alimentación */}
      <div style={{ ...card(), padding:14 }}>
        <p style={{ margin:"0 0 10px", fontSize:12, fontWeight:700 }}>🌾 Tabla de Alimentación por Etapa</p>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
            <thead><tr style={{ background:"#f9fafb" }}>
              {["Estado","Tipo Alimento","Categoría","Días","Consumo/día","Agua/día"].map(h=><th key={h} style={{ padding:"7px 10px", textAlign:"left", fontSize:9, fontWeight:700, color:"#6b7280", textTransform:"uppercase", whiteSpace:"nowrap" }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {[
                { ests:["NACIDO","DESTETE"],                        tipo:"Inicio",        cat:"LACTANTE",    dias:"0-14",  c:5,  a:50  },
                { ests:["RECRIA"],                                   tipo:"Crecimiento",   cat:"RECRIA",      dias:"15-45", c:20, a:75  },
                { ests:["ENGORDE"],                                  tipo:"Acabado",       cat:"ENGORDE",     dias:"46-85", c:55, a:100 },
                { ests:["REPRODUCTOR","NUEVO REPRODUCTOR","PARTO"], tipo:"Reproductores", cat:"REPRODUCTOR", dias:"90>",   c:76, a:180 },
              ].map((r,i) => <tr key={i} style={{ borderBottom:"1px solid #f9fafb" }}>
                <td style={{ padding:"7px 10px" }}><div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>{r.ests.map(e=><Badge key={e} estado={e}/>)}</div></td>
                <td style={{ padding:"7px 10px", fontWeight:600 }}>{r.tipo}</td>
                <td style={{ padding:"7px 10px" }}>{r.cat}</td>
                <td style={{ padding:"7px 10px" }}>{r.dias}</td>
                <td style={{ padding:"7px 10px", fontWeight:700, color:"#15803d" }}>{r.c} g/día</td>
                <td style={{ padding:"7px 10px", fontWeight:700, color:"#2563eb" }}>{r.a} ml/día</td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ════════════ DASHBOARD SUB-TAB ════════════
  const SubTab = ({ lista, titulo, icon, color }) => {
    const pm = lista.length ? Math.round(lista.reduce((s,c)=>s+Math.max(+c.pesoNacer||0,+c.pesoDestete||0,+c.pesoRecria||0,+c.pesoEngorde||0,+c.pesoReproductor||0),0)/lista.length) : 0;
    const br = RAZAS.map(r=>({name:r,v:lista.filter(c=>c.raza===r).length})).filter(r=>r.v>0);
    return (
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:9 }}>
          <KPI l="Total"    v={lista.length}                          ic={icon} c={color}/>
          <KPI l="Peso prom." v={pm}                                  ic="⚖️"   c="#374151" unit=" g"/>
          <KPI l="Machos"   v={lista.filter(c=>c.sexo==="MACHO").length} ic="♂️" c="#1d4ed8"/>
          <KPI l="Hembras"  v={lista.filter(c=>c.sexo==="HEMBRA").length} ic="♀️" c="#9d174d"/>
          <KPI l="PERU"     v={lista.filter(c=>c.raza==="PERU").length}  ic="🏷️" c="#15803d"/>
          <KPI l="INTI"     v={lista.filter(c=>c.raza==="INTI").length}  ic="🏷️" c="#d97706"/>
          <KPI l="ANDINA"   v={lista.filter(c=>c.raza==="ANDINA").length} ic="🏷️" c="#7c3aed"/>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"180px 1fr", gap:12 }}>
          <div style={{ ...card(), padding:14 }}>
            <p style={{ margin:"0 0 8px", fontSize:11, fontWeight:700 }}>Por Raza</p>
            {br.length===0
              ? <p style={{ color:"#9ca3af", fontSize:11 }}>Sin datos</p>
              : <ResponsiveContainer width="100%" height={130}><BarChart data={br} margin={{ left:-28 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/><XAxis dataKey="name" tick={{ fontSize:8 }}/><YAxis tick={{ fontSize:8 }}/>
                  <Tooltip/><Bar dataKey="v" fill={color} radius={[4,4,0,0]} name="Cuyes"/>
                </BarChart></ResponsiveContainer>}
          </div>
          <div style={{ ...card(), overflow:"hidden" }}>
            <div style={{ padding:"9px 14px", borderBottom:"1px solid #f3f4f6", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ fontWeight:800, fontSize:13 }}>{icon} {titulo}</span>
              <span style={{ background:"#dcfce7", color:"#166534", borderRadius:99, padding:"2px 10px", fontSize:11, fontWeight:700 }}>{lista.length} cuyes</span>
            </div>
            {lista.length===0
              ? <div style={{ padding:32, textAlign:"center", color:"#9ca3af", fontSize:12 }}>Sin registros en esta categoría</div>
              : <div style={{ overflowX:"auto", maxHeight:220, overflowY:"auto" }}>
                  <table style={{ width:"100%", borderCollapse:"collapse" }}>
                    <thead><tr style={{ background:"#f9fafb", position:"sticky", top:0 }}>
                      {["Item","Jaula","Madre","Padre","Raza","Sexo","Edad","N°Crías","Estado"].map(h=><th key={h} style={{ padding:"6px 10px", textAlign:"left", fontSize:9, fontWeight:700, color:"#6b7280", textTransform:"uppercase", whiteSpace:"nowrap" }}>{h}</th>)}
                    </tr></thead>
                    <tbody>
                      {lista.map(c=><tr key={c.id} style={{ borderBottom:"1px solid #f9fafb" }}>
                        <td style={{ padding:"6px 10px", fontSize:11, fontWeight:700 }}>{c.item}</td>
                        <td style={{ padding:"6px 10px", fontSize:11 }}>{c.jaula}</td>
                        <td style={{ padding:"6px 10px", fontSize:10 }}>{c.madre}</td>
                        <td style={{ padding:"6px 10px", fontSize:10 }}>{c.padre}</td>
                        <td style={{ padding:"6px 10px", fontSize:11 }}>{c.raza}</td>
                        <td style={{ padding:"6px 10px", fontSize:11 }}>{c.sexo}</td>
                        <td style={{ padding:"6px 10px", fontSize:11 }}>{calcEdad(c.fechaNac)} d</td>
                        <td style={{ padding:"6px 10px", fontSize:11, textAlign:"center" }}>{c.nCrias||0}</td>
                        <td style={{ padding:"6px 10px" }}><Badge estado={c.estado}/></td>
                      </tr>)}
                    </tbody>
                  </table>
                </div>}
          </div>
        </div>
      </div>
    );
  };

  // ════════════ REGISTRO ════════════
  const ViewCuyes = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:10, height:"100%", overflow:"hidden" }}>
      <div style={{ ...card(), padding:9, display:"flex", gap:7, flexWrap:"wrap", flexShrink:0 }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Item, ID, jaula, madre…" style={{ ...inp, flex:1, minWidth:150 }}/>
        <select value={fEst}  onChange={e=>setFEst(e.target.value)}  style={{ ...inp, width:"auto" }}><option value="">Todos estados</option>{ESTADOS.map(e=><option key={e}>{e}</option>)}</select>
        <select value={fRaza} onChange={e=>setFRaza(e.target.value)} style={{ ...inp, width:"auto" }}><option value="">Todas razas</option>{RAZAS.map(r=><option key={r}>{r}</option>)}</select>
        {(search||fEst||fRaza) && <button onClick={()=>{setSearch("");setFEst("");setFRaza("");}} style={bstyle("#f3f4f6","#374151",{ padding:"5px 9px" })}>✕</button>}
        <button onClick={exportCSV} style={bstyle("#1d4ed8","white",{ padding:"5px 11px" })}>📊 CSV</button>
      </div>
      <div style={{ ...card(), overflow:"hidden", flex:1, display:"flex", flexDirection:"column" }}>
        <div style={{ overflowY:"auto", flex:1 }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead><tr style={{ background:"#f9fafb", position:"sticky", top:0, zIndex:1 }}>
              {["Item","Fecha","Estado","ID Cuy","Raza","Sexo","Jaula","Madre","Padre","Edad","N°Crías","P.Nacer(g)","P.Engorde(g)","Comprador","Acciones"].map(h=>(
                <th key={h} style={{ padding:"7px 8px", textAlign:"left", fontSize:9, fontWeight:700, color:"#6b7280", textTransform:"uppercase", whiteSpace:"nowrap" }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {filtered.length===0
                ? <tr><td colSpan={15} style={{ padding:32, textAlign:"center", color:"#9ca3af" }}>Sin resultados</td></tr>
                : filtered.map(c=><tr key={c.id} style={{ borderBottom:"1px solid #f9fafb" }}>
                    <td style={{ padding:"6px 8px", fontWeight:800, fontSize:11 }}>{c.item}</td>
                    <td style={{ padding:"6px 8px", fontSize:10, color:"#6b7280" }}>{c.fecha}</td>
                    <td style={{ padding:"6px 8px" }}><Badge estado={c.estado}/></td>
                    <td style={{ padding:"6px 8px", fontSize:11 }}>{c.idCuy}</td>
                    <td style={{ padding:"6px 8px", fontSize:11 }}>{c.raza}</td>
                    <td style={{ padding:"6px 8px", fontSize:11 }}>{c.sexo}</td>
                    <td style={{ padding:"6px 8px", fontSize:11, fontWeight:700 }}>{c.jaula}</td>
                    <td style={{ padding:"6px 8px", fontSize:10 }}>{c.madre}</td>
                    <td style={{ padding:"6px 8px", fontSize:10 }}>{c.padre}</td>
                    <td style={{ padding:"6px 8px", fontSize:11 }}>{calcEdad(c.fechaNac)} d</td>
                    <td style={{ padding:"6px 8px", fontSize:11, textAlign:"center" }}>{c.nCrias||0}</td>
                    <td style={{ padding:"6px 8px", fontSize:11 }}>{c.pesoNacer||"—"}</td>
                    <td style={{ padding:"6px 8px", fontSize:11 }}>{c.pesoEngorde||"—"}</td>
                    <td style={{ padding:"6px 8px", fontSize:11 }}>{c.comprador||"—"}</td>
                    <td style={{ padding:"6px 8px" }}>
                      <div style={{ display:"flex", gap:3 }}>
                        <button onClick={()=>openEdit(c)} style={bstyle("#dcfce7","#166534",{ padding:"3px 6px", fontSize:10, borderRadius:5 })}>✏️</button>
                        <button onClick={()=>askDel(`¿Eliminar ${c.item}?`,()=>delCuy(c.id))} style={bstyle("#fee2e2","#991b1b",{ padding:"3px 6px", fontSize:10, borderRadius:5 })}>🗑️</button>
                      </div>
                    </td>
                  </tr>)}
            </tbody>
          </table>
        </div>
        <div style={{ padding:"6px 10px", background:"#f9fafb", fontSize:10, color:"#6b7280", borderTop:"1px solid #f3f4f6", display:"flex", justifyContent:"space-between" }}>
          <span><b>{filtered.length}</b> de <b>{cuyes.length}</b> registros</span>
          <span>♂ {machos} · ♀ {hembras}</span>
        </div>
      </div>
    </div>
  );

  const ViewAlertas = () => (
    <div style={{ overflowY:"auto", height:"100%" }}>
      {alertas.length===0
        ? <div style={{ ...card(), padding:60, textAlign:"center" }}><div style={{ fontSize:44 }}>✅</div><p style={{ color:"#6b7280",margin:0 }}>Sin alertas activas</p></div>
        : alertas.map((a,i)=>{ const s={danger:{bg:"#fef2f2",bd:"#fecaca",ic:"🔴",tl:"Crítico"},warn:{bg:"#fffbeb",bd:"#fde68a",ic:"🟡",tl:"Advertencia"},info:{bg:"#eff6ff",bd:"#bfdbfe",ic:"🔵",tl:"Info"}}[a.tipo]||{}; return <div key={i} style={{ background:s.bg, border:`1px solid ${s.bd}`, borderRadius:12, padding:"12px 16px", display:"flex", gap:12, marginBottom:10 }}><span style={{ fontSize:18 }}>{s.ic}</span><div><div style={{ fontSize:10, fontWeight:700, color:"#6b7280", textTransform:"uppercase", marginBottom:2 }}>{s.tl}</div><div style={{ fontSize:13, color:"#374151" }}>{a.msg}</div></div></div>; })}
    </div>
  );

  const ViewRep = () => (
    <div style={{ overflowY:"auto", height:"100%", display:"flex", flexDirection:"column", gap:12 }}>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))", gap:9 }}>
        {[{ l:"Total",v:cuyes.length,ic:"🐾",c:"#15803d"},{l:"Mortalidad",v:byEst("MORTALIDAD").length,ic:"💀",c:"#dc2626"},{l:"Ventas",v:byEst("VENTA").length,ic:"🏷️",c:"#6b7280"},{l:"Tratamientos",v:byEst("TRATAMIENTO").length,ic:"💊",c:"#c2410c"},{l:"Partos totales",v:byEst("PARTO").length,ic:"🍼",c:"#f97316"}].map((k,i)=><KPI key={i} {...k}/>)}
      </div>
      <div style={{ ...card(), padding:14 }}>
        <p style={{ margin:"0 0 8px", fontSize:12, fontWeight:700 }}>Enfermedades registradas</p>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
          {ENFERMEDADES.map(e=>{ const cnt=cuyes.filter(c=>c.tratamiento===e||c.mortalidad===e).length; return <div key={e} style={{ background:cnt>0?"#fef2f2":"#f9fafb", border:`1px solid ${cnt>0?"#fecaca":"#e5e7eb"}`, borderRadius:8, padding:"6px 12px", fontSize:11 }}><b style={{ color:cnt>0?"#dc2626":"#6b7280" }}>{e}</b><span style={{ color:"#9ca3af", marginLeft:6 }}>({cnt})</span></div>; })}
        </div>
      </div>
      <div style={{ ...card(), padding:14 }}>
        <p style={{ margin:"0 0 8px", fontSize:12, fontWeight:700 }}>Exportar</p>
        <div style={{ display:"flex", gap:10 }}>
          <button onClick={exportCSV} style={bstyle("#15803d","white")}>📊 CSV</button>
          <button onClick={()=>window.print()} style={bstyle("#1d4ed8","white")}>🖨️ Imprimir</button>
        </div>
      </div>
    </div>
  );

  // ════════════ MODAL FORMULARIO (espejo del Excel) ════════════
  const alm  = getAlm(form.estado);
  const edad = calcEdad(form.fechaNac);

  // Fila del formulario estilo Excel
  const FR = ({ label, bg, bold, children }) => (
    <div style={{ display:"grid", gridTemplateColumns:"160px 1fr", borderBottom:"1px solid #e5e7eb", minHeight:28 }}>
      <div style={{ background:bg||"#f3f4f6", padding:"4px 8px", display:"flex", alignItems:"center", borderRight:"1px solid #e5e7eb" }}>
        <span style={{ fontSize:9, fontWeight:bold?800:600, color:"#374151", textTransform:"uppercase", letterSpacing:"0.02em" }}>{label}</span>
      </div>
      <div style={{ padding:"3px 8px", display:"flex", alignItems:"center", background:"white" }}>{children}</div>
    </div>
  );
  const FI = ({ fld, type="text", opts, ph, ro }) => {
    const style = { ...inp, padding:"3px 5px", fontSize:11, border:"none", background:"transparent", width:"100%" };
    if (ro) return <span style={{ fontSize:11, fontWeight:600, color:"#14532d" }}>{form[fld]||"—"}</span>;
    if (opts) return <select value={form[fld]||""} onChange={e=>setForm({...form,[fld]:e.target.value})} style={style}><option value="">—</option>{opts.map(o=><option key={o}>{o}</option>)}</select>;
    return <input type={type} step={type==="number"?"1":undefined} placeholder={ph} value={form[fld]||""} onChange={e=>setForm({...form,[fld]:e.target.value})} style={style}/>;
  };

  const ModalCuy = () => (
    <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.58)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200, padding:10 }}>
      <div style={{ background:"white", borderRadius:14, width:"100%", maxWidth:500, maxHeight:"96%", overflowY:"auto", boxShadow:"0 20px 60px rgba(0,0,0,0.3)" }}>

        {/* Cabecera */}
        <div style={{ background:"#14532d", padding:"9px 14px", borderRadius:"14px 14px 0 0", display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
          <div style={{ color:"white", fontWeight:800, fontSize:13 }}>🌿 {editId?"Editar Registro":"Nuevo Registro"} — CuyTech Farm</div>
          <button onClick={()=>setModal(null)} style={{ background:"rgba(255,255,255,0.2)", color:"white", border:"none", borderRadius:6, padding:"2px 9px", cursor:"pointer", fontSize:15 }}>×</button>
        </div>

        {/* Barra tipo Excel */}
        <div style={{ background:"#f0fdf4", padding:"5px 10px", borderBottom:"2px solid #d1fae5", display:"flex", gap:6, alignItems:"center" }}>
          <button onClick={saveCuy} style={bstyle("#15803d","white",{ padding:"4px 14px", borderRadius:20, fontSize:11 })}>GUARDAR</button>
          <button onClick={()=>setModal(null)} style={bstyle("#e5e7eb","#374151",{ padding:"4px 14px", borderRadius:20, fontSize:11 })}>CANCELAR</button>
          {alm && <span style={{ marginLeft:"auto", background:"#dcfce7", border:"1px solid #bbf7d0", borderRadius:20, padding:"2px 10px", fontSize:10, color:"#15803d", fontWeight:600 }}>
            🌾 {alm.tipo} · {alm.consumo}g/día · {alm.agua}ml agua
          </span>}
        </div>

        {/* Formulario estilo hoja Excel */}
        <div style={{ margin:"8px", border:"1px solid #d1d5db", borderRadius:6, overflow:"hidden" }}>
          <FR label="ITEM"                    bg="#d1d5db"><span style={{ fontWeight:800, color:"#14532d", fontSize:12 }}>{form.item}</span></FR>
          <FR label="FECHA"                   bg="#e5e7eb"><FI fld="fecha" type="date"/></FR>
          <FR label="ESTADO"                  bg={EC[form.estado]?.bg||"#e5e7eb"} bold>
            <select value={form.estado||""} onChange={e=>setForm({...form,estado:e.target.value})} style={{ ...inp, padding:"3px 5px", fontSize:11, border:"none", background:"transparent", fontWeight:700, color:EC[form.estado]?.c||"#374151", width:"100%" }}>
              {ESTADOS.map(e=><option key={e}>{e}</option>)}
            </select>
          </FR>
          <FR label="FECHA NACIMIENTO"><FI fld="fechaNac" type="date"/></FR>
          <FR label="EDAD (Días)"              bg="#f9fafb"><span style={{ fontSize:11, fontWeight:700, color:"#374151" }}>{typeof edad==="number"?`${edad} días`:"-"}</span></FR>
          <FR label="ID CUY"><FI fld="idCuy" ph="CUY-001"/></FR>
          <FR label="SEXO"><FI fld="sexo" opts={["MACHO","HEMBRA"]}/></FR>
          <FR label="RAZA"><FI fld="raza" opts={RAZAS}/></FR>
          <FR label="MADRE (H)"><FI fld="madre" opts={MADRES}/></FR>
          <FR label="PADRE (M)"><FI fld="padre" opts={PADRES}/></FR>
          <FR label="Nº JAULA (J)"><FI fld="jaula" opts={JAULAS}/></FR>

          {/* Pesos por etapa con colores del Excel */}
          <FR label="PESO AL NACER (g)"              bg="#93c5fd" bold><FI fld="pesoNacer" type="number" ph="gramos"/></FR>
          <FR label="PESO DESPUÉS DEL PARTO (g)"     bg="#fdba74" bold><FI fld="pesoParto" type="number" ph="gramos"/></FR>
          <FR label="Nº CRÍAS NACIDAS"><FI fld="nCrias" type="number" ph="0"/></FR>
          <FR label="PESO DESTETE (g)"               bg="#fde047" bold><FI fld="pesoDestete" type="number" ph="gramos"/></FR>
          <FR label="PESO RECRÍA (g)"                bg="#fde047" bold><FI fld="pesoRecria" type="number" ph="gramos"/></FR>
          <FR label="PESO ENGORDE (g)"               bg="#6ee7b7" bold><FI fld="pesoEngorde" type="number" ph="gramos"/></FR>
          <FR label="PESO REPRODUCTOR/EMPADRE (g)"   bg="#fdba74" bold><FI fld="pesoReproductor" type="number" ph="gramos"/></FR>
          <FR label="NUEVO REPRODUCTOR (g)"><FI fld="nuevoReproductor" type="number" ph="gramos"/></FR>

          {/* Eventos */}
          <FR label="MORTALIDAD"><FI fld="mortalidad" opts={["",...ENFERMEDADES,"Accidente","Otra causa"]}/></FR>
          <FR label="VENTA/PRECIO (S/)"><FI fld="ventaPrecio" type="number" ph="0.00"/></FR>
          <FR label="COMPRADOR"><FI fld="comprador" opts={["",...COMPRADORES]}/></FR>
          <FR label="TRATAMIENTO/ENFERMEDAD"          bg="#fdba74" bold><FI fld="tratamiento" opts={["",...ENFERMEDADES]}/></FR>
          <FR label="ABORTO"><FI fld="aborto" opts={["","Sí","No","En curso"]}/></FR>
          <FR label="COMENTARIO"                      bg="#e5e7eb">
            <textarea value={form.comentario||""} onChange={e=>setForm({...form,comentario:e.target.value})} rows={2} style={{ ...inp, border:"none", background:"transparent", resize:"vertical", padding:"2px 0", width:"100%", fontSize:11 }}/>
          </FR>
        </div>
      </div>
    </div>
  );

  const ModalConfirm = () => (
    <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.55)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200 }}>
      <div style={{ background:"white", borderRadius:14, padding:22, maxWidth:290, width:"90%", textAlign:"center" }}>
        <div style={{ fontSize:34, marginBottom:8 }}>⚠️</div>
        <h3 style={{ margin:"0 0 6px", fontSize:14 }}>{cfMsg}</h3>
        <p style={{ fontSize:11, color:"#6b7280", margin:"0 0 14px" }}>Esta acción no se puede deshacer.</p>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={()=>setModal(null)} style={bstyle("#f3f4f6","#374151",{ flex:1, padding:9 })}>Cancelar</button>
          <button onClick={()=>{ cfFn&&cfFn(); }} style={bstyle("#dc2626","white",{ flex:1, padding:9 })}>Eliminar</button>
        </div>
      </div>
    </div>
  );

  // ════════════ LAYOUT HORIZONTAL ════════════
  return (
    <div style={{ display:"flex", flexDirection:"column", height:700, fontFamily:"system-ui,sans-serif", background:"#f0fdf4", borderRadius:12, overflow:"hidden" }}>

      <header style={{ background:"#14532d", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"9px 18px 0" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ fontSize:20 }}>🌿</span>
            <div>
              <div style={{ fontSize:15, fontWeight:800, color:"white", lineHeight:1 }}>CuyTech Farm</div>
              <div style={{ fontSize:9, color:"rgba(255,255,255,0.4)" }}>Sistema de Registro Cuyes · Lima, Perú</div>
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ fontSize:9, color:sync==="saving"?"#fde68a":"rgba(255,255,255,0.45)", display:"flex", alignItems:"center", gap:4 }}>
              <span style={{ width:5, height:5, borderRadius:99, background:sync==="saving"?"#fde68a":"#4ade80", display:"inline-block" }}/>
              {sync==="saving"?"Guardando…":"Sincronizado ☁️"}
            </div>
            <span style={{ fontSize:9, color:"rgba(255,255,255,0.3)" }}>{cuyes.length} registros</span>
            <button onClick={openAdd} style={bstyle("#4ade80","#14532d",{ padding:"5px 13px", fontSize:11, borderRadius:20 })}>+ Nuevo Registro</button>
          </div>
        </div>
        <nav style={{ display:"flex", padding:"5px 18px 0", gap:1, overflowX:"auto" }}>
          {NAV.map(v=>(
            <button key={v.id} onClick={()=>{ setView(v.id); if(v.id==="dash") setDashTab("general"); }}
              style={{ background:view===v.id?"white":"transparent", color:view===v.id?"#15803d":"rgba(255,255,255,0.65)", border:"none", borderRadius:"8px 8px 0 0", padding:"7px 13px", fontWeight:view===v.id?700:400, fontSize:12, cursor:"pointer", fontFamily:"system-ui", display:"flex", alignItems:"center", gap:4, whiteSpace:"nowrap" }}>
              {v.icon} {v.label}
              {v.badge>0 && <span style={{ background:"#dc2626", color:"white", borderRadius:99, fontSize:8, fontWeight:800, padding:"1px 5px" }}>{v.badge}</span>}
            </button>
          ))}
        </nav>
      </header>

      {view==="dash" && (
        <div style={{ background:"white", borderBottom:"2px solid #e5e7eb", padding:"0 18px", display:"flex", flexShrink:0, overflowX:"auto" }}>
          {DASH_TABS.map(t=>(
            <button key={t.id} onClick={()=>setDashTab(t.id)}
              style={{ background:"transparent", border:"none", borderBottom:dashTab===t.id?"2.5px solid #15803d":"2.5px solid transparent", color:dashTab===t.id?"#15803d":"#6b7280", padding:"9px 13px", fontWeight:dashTab===t.id?700:400, fontSize:11, cursor:"pointer", fontFamily:"system-ui", whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:4 }}>
              {t.icon} {t.label}{t.cnt!==null ? ` (${t.cnt})` : ""}
            </button>
          ))}
        </div>
      )}

      <main style={{ flex:1, overflow:"hidden", position:"relative" }}>
        <div style={{ height:"100%", overflowY:"auto", padding:16, boxSizing:"border-box" }}>
          {view==="dash"    && dashTab==="general" && <ViewDashGeneral/>}
          {view==="dash"    && dashTab==="repM"    && <SubTab lista={repM}    titulo="Reproductores Macho"  icon="♂️" color="#1d4ed8"/>}
          {view==="dash"    && dashTab==="repH"    && <SubTab lista={repH}    titulo="Reproductoras Hembra" icon="♀️" color="#9d174d"/>}
          {view==="dash"    && dashTab==="lact"    && <SubTab lista={lact}    titulo="Lactantes"            icon="🍼" color="#0891b2"/>}
          {view==="dash"    && dashTab==="recria"  && <SubTab lista={recria}  titulo="Recría"               icon="🌱" color="#7c3aed"/>}
          {view==="dash"    && dashTab==="engorde" && <SubTab lista={engorde} titulo="Engorde"              icon="⚖️" color="#d97706"/>}
          {view==="cuyes"   && <ViewCuyes/>}
          {view==="alertas" && <ViewAlertas/>}
          {view==="rep"     && <ViewRep/>}
        </div>
        {modal==="cuy"     && <ModalCuy/>}
        {modal==="confirm" && <ModalConfirm/>}
      </main>
    </div>
  );
}
