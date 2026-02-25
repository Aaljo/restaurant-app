const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let menu = [
  { name: "French Fries", price: 50, available: true },
  { name: "Chicken Strips", price: 100, available: true },
  { name: "Chicken Nuggets", price: 60, available: true },
  { name: "Chicken Popcorn", price: 60, available: true },
  { name: "Pani Puri", price: 50, available: true },
  { name: "Jabal Cheese", price: 45, available: true },
  { name: "Twixter", price: 85, available: true },

  { name: "Mohabat ka Sarbath", price: 60, available: true },
  { name: "Rose Milk", price: 40, available: true },
  { name: "Juice", price: 45, available: true },
  { name: "Hot Chocolate", price: 65, available: true },
  { name: "Mojito", price: 50, available: true },

  { name: "Loaded Fries", price: 100, available: true },   // NEW
  { name: "Twixter Box", price: 130, available: true }     // NEW
];

let activeOrders = [];
let pastOrders = [];

function sync() {
  io.emit("sync", { menu, activeOrders, pastOrders });
}

io.on("connection", socket => {

  socket.emit("sync", { menu, activeOrders, pastOrders });

  socket.on("newOrder", order => {
    const valid = order.items.filter(i =>
      menu.find(m => m.name === i.name && m.available)
    );

    if (!valid.length) {
      socket.emit("orderRejected", "Items are out of stock!");
      return;
    }

    const total = valid.reduce((s, i) => s + i.price * i.qty, 0);

    activeOrders.push({
      id: Date.now(),
      customer: order.customer,
      items: valid,
      total,
      status: "queue"
    });

    sync();
  });

  socket.on("setReady", id => {
    activeOrders.forEach(o => { if (o.id === id) o.status = "ready"; });
    sync();
  });

  socket.on("delivered", id => {
    const done = activeOrders.find(o => o.id === id);
    activeOrders = activeOrders.filter(o => o.id !== id);
    if (done) pastOrders.unshift(done);
    sync();
  });

  socket.on("toggleStock", name => {
    const item = menu.find(m => m.name === name);
    if (item) item.available = !item.available;
    sync();
  });

  socket.on("updatePrice", ({ name, price }) => {
    const item = menu.find(m => m.name === name);
    if (item) item.price = Number(price);
    sync();
  });

  socket.on("addNewItem", ({ name, price }) => {
    menu.push({ name, price: Number(price), available: true });
    sync();
  });

});


const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
