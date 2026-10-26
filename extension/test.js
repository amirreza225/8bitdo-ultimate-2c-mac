const names = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "Select", "Start", "L3", "R3", "Up", "Down", "Left", "Right", "Home"];
function tick() {
  const pads = [...navigator.getGamepads()].filter(Boolean);
  if (pads.length) {
    let s = "";
    for (const p of pads) {
      s += `id: ${p.id}\nmapping: <span class="${p.mapping === "standard" ? "ok" : "bad"}">${p.mapping || "(none)"}</span>\n`;
      s += "left stick:  " + p.axes.slice(0, 2).map(a => a.toFixed(2)).join("  ") + "\n";
      s += "right stick: " + p.axes.slice(2, 4).map(a => a.toFixed(2)).join("  ") + "\n";
      s += "pressed: " + p.buttons.map((b, i) => b.pressed ? `<b>${names[i] || i}</b>` : null).filter(Boolean).join(" ") + "\n\n";
    }
    document.getElementById("o").innerHTML = s;
  } else {
    document.getElementById("o").textContent = "Press any button on the controller…";
  }
  requestAnimationFrame(tick);
}
tick();
