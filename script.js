let durations = { focus: 25, short: 5, long: 15 };
let labels = { focus: "Time to focus", short: "Take a short break", long: "Take a long break" };
let mode = "focus";
let secondsLeft = durations.focus * 60;
let timer = null;
let sessions = 0;

function render() {
  let minutes = Math.floor(secondsLeft / 60);
  let seconds = secondsLeft % 60;
  let text = String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  document.getElementById("time").textContent = text;
  document.title = text + " - Pomodoro";
  let total = durations[mode] * 60;
  let percent = ((total - secondsLeft) / total) * 100;
  document.getElementById("fill").style.width = percent + "%";
}

function toggleTimer() {
  if (timer === null) {
    timer = setInterval(tick, 1000);
    document.getElementById("toggleBtn").textContent = "Pause";
  } else {
    pauseTimer();
  }
}
function pauseTimer() {
  clearInterval(timer);
  timer = null;
  document.getElementById("toggleBtn").textContent = "Start";
}
function resetTimer() {
  pauseTimer();
  secondsLeft = durations[mode] * 60;
  render();
}

function tick() {
  secondsLeft--;
  render();
  if (secondsLeft <= 0) {
    finishRound();
  }
}

function finishRound() {
  pauseTimer();
  let next = "focus";
  if (mode === "focus") {
    sessions++;
    document.getElementById("count").textContent = sessions;
    let item = document.createElement("li");
    item.textContent = "Focus session " + sessions + " completed";
    document.getElementById("history").appendChild(item);
    next = (sessions % 4 === 0) ? "long" : "short";
  }
  setMode(next);
  document.getElementById("message").textContent = "Round finished! Now: " + labels[next];
}

function setMode(newMode) {
  mode = newMode;
  let names = ["focus", "short", "long"];
  for (let i = 0; i < names.length; i++) {
    if (names[i] === mode) {
      document.getElementById("btn-" + names[i]).classList.add("active");
    } else {
      document.getElementById("btn-" + names[i]).classList.remove("active");
    }
  }
  document.getElementById("label").textContent = labels[mode];
  resetTimer();
}

function saveSettings(event) {
  event.preventDefault();
  let f = Number(document.getElementById("focusMin").value);
  let s = Number(document.getElementById("shortMin").value);
  let l = Number(document.getElementById("longMin").value);
  let msg = document.getElementById("message");
  if (!Number.isInteger(f) || !Number.isInteger(s) || !Number.isInteger(l) ||
      f < 1 || s < 1 || l < 1 || f > 120 || s > 120 || l > 120) {
    msg.textContent = "Enter whole numbers from 1 to 120.";
    return;
  }
  durations.focus = f;
  durations.short = s;
  durations.long = l;
  resetTimer();
  msg.textContent = "Settings saved!";
}

render();

let authMode = "login";

function loadUsers() {
  try { return JSON.parse(localStorage.getItem("pomo_users")) || {}; }
  catch (e) { return {}; }
}
let users = loadUsers();
function saveUsers() {
  try { localStorage.setItem("pomo_users", JSON.stringify(users)); }
  catch (e) { console.log("Could not save accounts"); }
}

async function hashText(text) {
  if (!window.crypto || !crypto.subtle) { return "plain:" + text; }
  let bytes = new TextEncoder().encode(text);
  let buffer = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(buffer))
    .map(function (b) { return b.toString(16).padStart(2, "0"); })
    .join("");
}

function setAuthMode(m) {
  authMode = m;
  document.getElementById("tab-login").classList.toggle("active", m === "login");
  document.getElementById("tab-signup").classList.toggle("active", m === "signup");
  document.getElementById("confirm").classList.toggle("hidden", m === "login");
  document.getElementById("confirm").required = (m === "signup");
  document.getElementById("authBtn").textContent = (m === "login") ? "Log in" : "Create account";
  document.getElementById("authMsg").textContent = "";
}

async function handleAuth(event) {
  event.preventDefault();
  let name = document.getElementById("username").value.trim().toLowerCase();
  let pass = document.getElementById("password").value;
  let msg = document.getElementById("authMsg");

  if (name.length < 3) { msg.textContent = "Username needs at least 3 characters."; return; }
  if (pass.length < 6) { msg.textContent = "Password needs at least 6 characters."; return; }

  let hashed = await hashText(pass);

  if (authMode === "signup") {
    if (pass !== document.getElementById("confirm").value) { msg.textContent = "Passwords do not match."; return; }
    if (users[name] !== undefined) { msg.textContent = "That username is taken."; return; }
    users[name] = hashed;
    saveUsers();
    showApp(name);
  } else {
    if (users[name] === undefined || users[name] !== hashed) {
      msg.textContent = "Wrong username or password.";
      return;
    }
    showApp(name);
  }
}

function showApp(name) {
  document.getElementById("authCard").classList.add("hidden");
  document.getElementById("appCard").classList.remove("hidden");
  document.getElementById("welcome").textContent = "Hi, " + name + "!";
  document.getElementById("authForm").reset();
  document.getElementById("authMsg").textContent = "";
}

function logout() {
  pauseTimer();
  document.getElementById("appCard").classList.add("hidden");
  document.getElementById("authCard").classList.remove("hidden");
  setAuthMode("login");
}