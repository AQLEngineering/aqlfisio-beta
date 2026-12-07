// The sandbox has no network connection and keeps reservations in this tab only.
const form = document.getElementById("sandbox-form");
const operation = document.getElementById("operation");
const date = document.getElementById("sandbox-date");
const time = document.getElementById("sandbox-time");
const services = [{id:"svc1", name:"Fisioterapia", duration:45, professionals:[{id:"prof1",name:"Ana Silva"}]}];
const reservations = new Map();
const today = new Date();
today.setDate(today.getDate() + 1);
date.value = [today.getFullYear(), String(today.getMonth()+1).padStart(2,"0"), String(today.getDate()).padStart(2,"0")].join("-");

function updateFields() {
  const wantsDate = operation.value !== "services";
  const wantsTime = operation.value === "booking-requests";
  date.required = wantsDate;
  time.required = wantsTime;
  document.getElementById("date-field").hidden = !wantsDate;
  document.getElementById("time-field").hidden = !wantsTime;
  document.getElementById("sandbox-result").hidden = true;
}

operation.addEventListener("change", updateFields);
updateFields();
form.addEventListener("submit", event => {
  event.preventDefault();
  const op = operation.value;
  const selection = {serviceId:"svc1", professionalId:"prof1", date:date.value};
  const reserved = reservations.get(date.value) || new Set();
  const times = ["09:00","10:00","11:00","14:00","15:00","16:00"].filter(slot => !reserved.has(slot));
  let request = "GET /services";
  let status = 200;
  let response = {services};
  if (op === "availability") {
    request = "GET /availability?" + new URLSearchParams(selection);
    response = {date:date.value, times};
  } else if (op === "booking-requests") {
    const body = {...selection, time:time.value, name:"Utente Exemplo", phone:"000000000"};
    request = "POST /booking-requests\n" + JSON.stringify(body,null,2);
    if (times.includes(time.value)) {
      reserved.add(time.value);
      reservations.set(date.value,reserved);
      status = 201;
      response = {id:crypto.randomUUID(),status:"pending"};
    } else {
      status = 409;
      response = {error:"Horário indisponível."};
    }
  }
  document.getElementById("sandbox-result").hidden = false;
  document.getElementById("sandbox-request").textContent = request;
  document.getElementById("sandbox-response").textContent = "HTTP " + status + "\n" + JSON.stringify(response,null,2);
});
