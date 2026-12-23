import { rideLayout } from "../src/rides.js";
import { wreckLayout } from "../src/wrecks.js";
const rides = rideLayout();
const belt = wreckLayout(31337, rides);
const count = (list) => { const o = {}; for (const i of list) o[i.kind] = (o[i.kind] || 0) + 1; return o; };
console.log("rides", rides.length, count(rides));
console.log("belt", belt.length, count(belt));
