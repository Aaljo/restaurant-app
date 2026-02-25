const socket = io();

let cart = [];
let total = 0;

const path = location.pathname;
const isKitchen = path.includes("kitchen");
const isDelivery = path.includes("delivery");
const isOrder = path.includes("order");

// CART
function add(n, p) {
  const f = cart.find(i => i.name === n);
  if (f) f.qty++;
  else cart.push({ name: n, price: p, qty: 1 });
  renderCart();
}

function renderCart() {
  const c = document.getElementById("cart");
  const t = document.getElementById("total");
  if (!c) return;

  total = 0;
  c.innerHTML = "";

  cart.forEach((i, x) => {
    total += i.price * i.qty;
    c.innerHTML += `
      <li>${i.name} ₹${i.price} x${i.qty}
      <button onclick="inc(${x})">+</button>
      <button onclick="dec(${x})">-</button>
      <button onclick="del(${x})">❌</button></li>`;
  });

  t.textContent = total;
}

function inc(i){ cart[i].qty++; renderCart(); }
function dec(i){ cart[i].qty>1?cart[i].qty--:cart.splice(i,1); renderCart(); }
function del(i){ cart.splice(i,1); renderCart(); }

function sendOrder(){
  const n = document.getElementById("name");
  if(!n || cart.length===0) return;
  socket.emit("newOrder",{ customer:n.value, items:cart, total });
  cart=[]; total=0; renderCart(); n.value="";
}

function addNewItem(){
  const n=document.getElementById("newItemName").value;
  const p=document.getElementById("newItemPrice").value;
  if(!n||!p) return alert("Enter name and price");
  socket.emit("addNewItem",{name:n,price:p});
  document.getElementById("newItemName").value="";
  document.getElementById("newItemPrice").value="";
}

// SYNC
socket.on("sync",({menu,activeOrders,pastOrders})=>{

  const m=document.getElementById("menu");
  const km=document.getElementById("kitchenMenu");
  const q=document.getElementById("queue");
  const r=document.getElementById("ready");
  const h=document.getElementById("history");

  if(m){
    m.innerHTML="";
    menu.filter(x=>x.available).forEach(x=>{
      const d=document.createElement("div");
      d.className="order";
      d.innerHTML=`<strong>${x.name}</strong><br>
      ₹<input type="number" value="${x.price}" onchange="socket.emit('updatePrice',{name:'${x.name}',price:this.value})">`;
      const b=document.createElement("button");
      b.textContent="Add";
      b.onclick=()=>add(x.name,x.price);
      d.appendChild(b);
      m.appendChild(d);
    });
  }

  if(km){
    km.innerHTML="";
    menu.forEach(x=>{
      const d=document.createElement("div");
      d.className="order";
      d.innerHTML=`${x.name} ₹${x.price}<br>Status: ${x.available?"✅":"❌"}`;
      const b=document.createElement("button");
      b.textContent=x.available?"Out of Stock":"Restock";
      b.onclick=()=>socket.emit("toggleStock",x.name);
      d.appendChild(b);
      km.appendChild(d);
    });
  }

  if(q) q.innerHTML="";
  if(r) r.innerHTML="";
  if(h) h.innerHTML="";

  activeOrders.forEach(o=>{
    const d=document.createElement("div");
    d.className="order";
    d.innerHTML=`${o.customer}<br>${o.items.map(i=>`${i.name} x${i.qty}`).join(", ")}<br>₹${o.total}`;

    if(isKitchen && o.status==="queue"){
      const b=document.createElement("button");
      b.textContent="Ready";
      b.onclick=()=>socket.emit("setReady",o.id);
      d.appendChild(b);
      q.appendChild(d);
    }

    if(isOrder && o.status==="queue") q.appendChild(d);

    if((isOrder||isDelivery)&&o.status==="ready"){
      if(isDelivery){
        const b=document.createElement("button");
        b.textContent="Delivered";
        b.onclick=()=>socket.emit("delivered",o.id);
        d.appendChild(b);
      }
      r.appendChild(d);
    }
  });

  pastOrders.forEach(o=>{
    const d=document.createElement("div");
    d.className="order";
    d.innerHTML=`${o.customer}<br>${o.items.map(i=>`${i.name} x${i.qty}`).join(", ")}<br>₹${o.total} ✅`;
    h.appendChild(d);
  });
});

socket.on("orderRejected", m => alert(m));