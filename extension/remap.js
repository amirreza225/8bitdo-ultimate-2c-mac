// Remaps the 8BitDo Ultimate 2C Wired (USB 2dc8:301d) and 8BitDo Ultimate
// wireless (USB 2dc8:3012) controllers in D-input mode to the W3C "standard"
// gamepad layout, presented as an Xbox controller.
(() => {
  if (window.__eightBitDoRemap) return;
  window.__eightBitDoRemap = true;

  const MATCH = /2dc8.*(301d|3012)/i;
  const SPOOF_ID = "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)";

  // standard index -> raw button index
  const BUTTONS = {
    0: 0,   // A
    1: 1,   // B
    2: 3,   // X
    3: 4,   // Y
    4: 6,   // LB
    5: 7,   // RB
    6: 8,   // LT
    7: 9,   // RT
    8: 10,  // Select / View
    9: 11,  // Start / Menu
    10: 13, // L3
    11: 14, // R3
    16: 12, // Home
  };

  const proto = (typeof Gamepad !== "undefined") ? Gamepad.prototype : Object.prototype;
  const btnProto = (typeof GamepadButton !== "undefined") ? GamepadButton.prototype : Object.prototype;
  const native = Navigator.prototype.getGamepads;
  const triggerAxisSeen = {};

  const button = (value) => {
    const b = Object.create(btnProto);
    Object.defineProperties(b, {
      pressed: { value: value > 0.1, enumerable: true },
      touched: { value: value > 0.1, enumerable: true },
      value: { value, enumerable: true },
    });
    return b;
  };

  const raw = (p, i) => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);

  // Hat switch reported as one axis: -1 + k*(2/7) for direction k (0=up, clockwise), >1 when centered.
  const hat = (v) => {
    const d = { up: 0, down: 0, left: 0, right: 0 };
    if (v === undefined || Math.abs(v) > 1.05) return d;
    const k = Math.round((v + 1) * 3.5) & 7;
    d.up = (k === 7 || k === 0 || k === 1) ? 1 : 0;
    d.right = (k >= 1 && k <= 3) ? 1 : 0;
    d.down = (k >= 3 && k <= 5) ? 1 : 0;
    d.left = (k >= 5 && k <= 7) ? 1 : 0;
    return d;
  };

  // Analog trigger axes rest at -1; only trust them once we've seen that.
  // Until then fall back to the digital button, which fires partway through the pull.
  const trigger = (p, axis, digital) => {
    const v = p.axes[axis];
    if (v === undefined) return digital;
    const key = p.index + ":" + axis;
    if (v <= -0.9) triggerAxisSeen[key] = true;
    return triggerAxisSeen[key] ? Math.min(1, Math.max(0, (v + 1) / 2)) : digital;
  };

  // The sticks report a square range (corners reach ~1.41); clamp to the unit circle like an Xbox pad.
  const stick = (x, y) => {
    const m = Math.hypot(x, y);
    return m > 1 ? [x / m, y / m] : [x, y];
  };

  const remap = (p) => {
    const a = p.axes;
    const [leftX, leftY] = stick(a[0] ?? 0, a[1] ?? 0);
    const [rightX, rightY] = stick(a[2] ?? 0, a.length > 5 ? a[5] : (a[3] ?? 0));
    const values = new Array(17).fill(0);
    for (const [std, r] of Object.entries(BUTTONS)) values[std] = raw(p, r);
    if (a.length > 5) {
      values[6] = trigger(p, 4, values[6]);
      values[7] = trigger(p, 3, values[7]);
    }
    const d = hat(a[a.length - 1]);
    values[12] = d.up; values[13] = d.down; values[14] = d.left; values[15] = d.right;

    const g = Object.create(proto);
    Object.defineProperties(g, {
      id: { value: SPOOF_ID, enumerable: true },
      index: { value: p.index, enumerable: true },
      connected: { value: p.connected, enumerable: true },
      timestamp: { value: p.timestamp, enumerable: true },
      mapping: { value: "standard", enumerable: true },
      axes: { value: Object.freeze([leftX, leftY, rightX, rightY]), enumerable: true },
      buttons: { value: Object.freeze(values.map(button)), enumerable: true },
      vibrationActuator: { value: p.vibrationActuator ?? null, enumerable: true },
      hapticActuators: { value: p.hapticActuators ?? [], enumerable: true },
      __original: { value: p },
    });
    return g;
  };

  // Reuse the remap while the native pad is unchanged, mirroring Chrome's object identity.
  // Chrome may update a native Gamepad in place, so rebuild whenever its timestamp or
  // connection state changes (a disconnect need not move the timestamp).
  const cache = new WeakMap();
  const wrap = (p) => {
    if (!p || !MATCH.test(p.id)) return p;
    const hit = cache.get(p);
    if (hit && hit.timestamp === p.timestamp && hit.connected === p.connected) return hit.g;
    const g = remap(p);
    cache.set(p, { timestamp: p.timestamp, connected: p.connected, g });
    return g;
  };

  const eventPad = (typeof GamepadEvent !== "undefined")
    ? Object.getOwnPropertyDescriptor(GamepadEvent.prototype, "gamepad")
    : undefined;

  // A reconnecting controller can reuse an index; drop its trigger calibration on disconnect.
  // Read the native pad so remapping the stale snapshot can't re-calibrate after the reset.
  window.addEventListener("gamepaddisconnected", (e) => {
    const p = eventPad && eventPad.get ? eventPad.get.call(e) : e.gamepad;
    for (const key of Object.keys(triggerAxisSeen)) {
      if (key.startsWith(p.index + ":")) delete triggerAxisSeen[key];
    }
  }, true);

  Navigator.prototype.getGamepads = function () {
    const pads = native.call(this);
    return Array.from(pads, wrap);
  };

  if (eventPad && eventPad.get) {
    Object.defineProperty(GamepadEvent.prototype, "gamepad", {
      configurable: true,
      enumerable: true,
      get() { return wrap(eventPad.get.call(this)); },
    });
  }
})();
