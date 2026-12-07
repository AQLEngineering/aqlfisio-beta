const params = new URLSearchParams(location.search);
const demo = params.get("teste") === "1";
const widget = params.get("widget");
const accent = params.get("cor");
const el = id => document.getElementById(id);
const form = document.querySelector("form");
const sections = [...form.querySelectorAll("section")];
const steps = [...document.querySelectorAll("ol li")];
const ana = {id:"ana", name:"Ana Silva"};
const rui = {id:"rui", name:"Rui Costa"};
const ines = {id:"ines", name:"Inês Rocha"};
const demoServices = [
  {id:"fisio", name:"Fisioterapia", duration:45, professionals:[ana,rui]},
  {id:"pos-op", name:"Reabilitação pós-operatória", duration:60, professionals:[rui]},
  {id:"pelvica", name:"Fisioterapia pélvica", duration:50, professionals:[ines]},
];
const demoShifts = {
  ana: {days:[1,2,3,4,5], start:540, end:720},
  rui: {days:[1,3,4,5], start:840, end:1020},
  ines: {days:[2,4,6], start:600, end:780},
};
function demoTimes({serviceId, professionalId, date}) {
  const service = demoServices.find(item => item.id === serviceId);
  if (!service?.professionals.some(person => person.id === professionalId)) return [];
  const shift = demoShifts[professionalId];
  if (!shift.days.includes(new Date(date+"T12:00:00Z").getUTCDay())) return [];
  const now = new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Lisbon",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());
  const times = [];
  for (let minute = shift.start; minute + service.duration <= shift.end; minute += service.duration) {
    const time = String(Math.floor(minute/60)).padStart(2,"0")+":"+String(minute%60).padStart(2,"0");
    if (date+" "+time > now) times.push(time);
  }
  return times;
}
const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Lisbon"}).format(new Date());
let services = [], step = 0, selectedTime = "", revision = 0, saving = false;
if (/^#[0-9a-f]{6}$/i.test(accent)) {
  document.documentElement.style.setProperty("--accent",accent);
  const channel = index => {const x=parseInt(accent.slice(index,index+2),16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4};
  document.documentElement.style.setProperty("--ink",.2126*channel(1)+.7152*channel(3)+.0722*channel(5)>.179?"#101010":"white");
}
el("clinic").textContent = params.get("clinica") || "AQL Fisio";
el("demo").hidden = !demo;
el("date").min = today;
function show(next) {
  step=next;
  sections.forEach((section,i)=>{section.hidden=i!==step;section.querySelectorAll("input,select").forEach(field=>field.disabled=i!==step)});
  steps.forEach((item,i)=>{if(i===step)item.setAttribute("aria-current","step");else item.removeAttribute("aria-current")});
  el("next").textContent=step===2?"Enviar pedido":"Continuar";
  el("back").hidden=step===0;
  el("status").textContent="";
}
function selection() {
  return {serviceId:el("service").value,professionalId:el("person").value,date:el("date").value};
}
async function request(path, values, post=false) {
  const url = new URL("https://djeijlkqypvaznmlvtxe.supabase.co/functions/v1/server/health/v1/"+path);
  url.searchParams.set("widget",widget);
  if(!post) for(const [key,value] of Object.entries(values)) url.searchParams.set(key,value);
  const response=await fetch(url,post?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(values)}:{cache:"no-store"});
  const data=await response.json();
  if(!response.ok) throw Object.assign(Error(data.error || "Não foi possível concluir o pedido."),{status:response.status});
  return data;
}
function updatePeople() {
  const service=services.find(s=>s.id===el("service").value);
  el("person").replaceChildren(...(service?.professionals || []).map(p=>new Option(p.name,p.id)));
  selectedTime="";
}
async function loadTimes() {
  const current=++revision;
  selectedTime=""; el("times").replaceChildren();el("next").disabled=true;
  if(!el("date").value || !el("date").validity.valid){el("status").textContent="Escolha uma data a partir de hoje.";return}
  el("status").textContent="A consultar horários…";
  try {
    const {times}=demo?{times:demoTimes(selection())}:await request("availability",selection());
    if(current!==revision || step!==1)return;
    el("status").textContent=times.length?"":"Sem horários disponíveis. Escolha outro dia.";
    for(const time of times){const button=document.createElement("button");button.type="button";button.textContent=time;button.setAttribute("aria-pressed","false");
      button.onclick=()=>{el("times").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));selectedTime=time;el("next").disabled=false};el("times").append(button)}
  }catch{if(current===revision && step===1)el("status").textContent="Não foi possível consultar os horários. Tente novamente escolhendo o dia."}
}
el("service").onchange=updatePeople;
el("date").onchange=loadTimes;
el("back").onclick=()=>{if(saving)return;revision++;show(step-1);el("next").disabled=false;if(step===1)loadTimes()};
form.onsubmit=async event=>{
  event.preventDefault();if(saving)return;
  if(step===0){show(1);el("date").value ||= today;await loadTimes();return}
  if(step===1){if(!selectedTime)return;show(2);el("summary").textContent=[el("service").selectedOptions[0].text,el("person").selectedOptions[0].text,el("date").value.split("-").reverse().join("/"),selectedTime].join(" · ");return}
  if(!el("name").value.trim() || !/^\+?[\d ()-]{6,30}$/.test(el("phone").value.trim())){el("status").textContent="Indique o nome e um telefone válido.";return}
  saving=true;el("next").disabled=true;el("back").disabled=true;el("status").textContent="A enviar…";
  try{
    if(!demo)await request("booking-requests",{...selection(),time:selectedTime,name:el("name").value.trim(),phone:el("phone").value.trim()},true);
    form.hidden=true;document.querySelector("ol").hidden=true;el("success").hidden=false;
    el("success").querySelector("p").textContent=demo?"Simulação concluída. Nenhum pedido foi enviado à clínica.":"O pedido aguarda confirmação da receção.";
  }catch(error){if(error.status===409){show(1);await loadTimes();el("status").textContent="Esse horário já foi ocupado. Escolha outro."}else{el("status").textContent=error.status && error.status<500?error.message:"Não foi possível confirmar o envio. Contacte a clínica antes de repetir."}}
  finally{saving=false;el("back").disabled=false;el("next").disabled=step===1&&!selectedTime}
};
async function init(){
  show(0);el("next").disabled=true;
  try{
    if(!demo && !/^[a-f0-9]{64}$/.test(widget))throw Error("Ligação de marcações inválida.");
    services=demo?demoServices:(await request("services",{})).services;
    el("service").replaceChildren(...services.map(s=>new Option(s.name+" · "+s.duration+" min",s.id)));updatePeople();
    el("next").disabled=!services.length;if(!services.length)el("status").textContent="A clínica ainda não disponibilizou serviços online.";
  }catch(error){el("status").textContent=error.message || "Não foi possível carregar os serviços."}
}
init();
