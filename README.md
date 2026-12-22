# 8BitDo Ultimate 2C Wired on macOS (Amazon Luna & browser games)

Make the **8BitDo Ultimate 2C Wired Controller** work on a Mac — tested with
**Amazon Luna** in Google Chrome on Apple Silicon. Also supports the
**8BitDo Ultimate wireless**.

macOS has no driver for this controller's default mode, and browsers don't
know its button layout. This project fixes both with no kernel extension,
no admin rights and no system changes.

## The problem

| Mode | USB ID | What macOS does |
|---|---|---|
| XInput (default) | `2dc8:310a` | Xbox 360 protocol (USB class `0xFF/0x5D/0x01`). macOS has no driver for it — the controller is completely ignored. |
| D-input | `2dc8:301d` (Ultimate 2C Wired), `2dc8:3012` (Ultimate wireless) | Standard USB HID gamepad. macOS loads its built-in HID driver, but browsers report it with a non-standard layout (`mapping: ""`), so Luna doesn't recognise it and buttons are scrambled. |

Writing a real macOS driver that creates a virtual Xbox controller isn't
possible for most people: it needs Apple-restricted entitlements
(`com.apple.developer.hid.virtual.device` or DriverKit), and macOS kills
unsigned processes that claim them.

## The fix

### 1. Put the controller in D-input mode

**Hold `B` while plugging in the USB cable.**

Check it worked: *System Information → USB* should show Product ID `0x301d`.
If it shows `0x310a`, unplug and try again. Repeat this whenever the
controller falls back to XInput mode.

### 2. Install the Chrome extension

The extension remaps the controller to the W3C *standard gamepad* layout and
presents it as an Xbox Wireless Controller, which Luna supports.

1. Download or clone this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Click the extension's toolbar icon and press buttons on the controller —
   the popup should show `mapping: standard` and correct button names.
5. Open Luna and play.

The extension runs on all Luna regions (`luna.amazon.com`, `.co.uk`, `.de`,
`.fr`, `.it`, `.es`, `.ca`) and on [hardwaretester.com](https://hardwaretester.com/gamepad)
for testing. Works in Chrome and other Chromium browsers (Edge, Brave), not Safari.

## Button mapping

| Controller | Raw (D-input) | Standard / Xbox |
|---|---|---|
| A / B / X / Y | buttons 0 / 1 / 3 / 4 | A / B / X / Y |
| LB / RB | buttons 6 / 7 | LB / RB |
| LT / RT | buttons 8 / 9 + axes 4 / 3 (analog) | LT / RT (analog) |
| Select / Start | buttons 10 / 11 | View / Menu |
| Home | button 12 | Guide |
| L3 / R3 | buttons 13 / 14 | L3 / R3 |
| L4 / R4 (back paddles) | buttons 2 / 5 | not mapped |
| Left stick | axes 0 / 1 | axes 0 / 1 |
| Right stick | axes 2 / 5 | axes 2 / 3 |
| D-pad | hat switch on axis 9 | buttons 12–15 (diagonals supported) |

The sticks natively report a square range (diagonals reach ~1.41). The
extension clamps each stick to the unit circle, like an Xbox controller, so
diagonal movement is never faster than straight movement. Values inside the
circle are untouched.

## Files

- `extension/` — the Chrome extension (Manifest V3)
  - `remap.js` — wraps `navigator.getGamepads()` and `GamepadEvent.gamepad`
  - `test.html`, `test.js` — popup that shows the remapped controller live
- `tools/raw-gamepad-test.html` — open in a browser to see the raw, unmapped
  button and axis numbers (useful for adapting this to other controllers)

## Adapting to other controllers

Change `MATCH` (vendor/product regex) and the `BUTTONS` / axis indices in
`extension/remap.js`, using `tools/raw-gamepad-test.html` to find the raw
numbers.

## Tested on

| | |
|---|---|
| Mac | Apple M1 Pro, macOS 27.0.1 |
| Browser | Google Chrome 155 |
| Controller | 8BitDo Ultimate 2C Wired, D-input mode (`2dc8:301d`), USB device version `0x0114` (as reported in XInput mode) |
| Also confirmed | 8BitDo Ultimate wireless, D-input mode (`2dc8:3012`) — tested over wireless and wired USB, same raw button/axis mapping |
| Service | Amazon Luna (luna.amazon.it) |

Other units of the same controller should behave the same, but these are
**untested**:

- other firmware versions (may change the USB ID or button order)
- the Ultimate 2C **Wireless** / **Bluetooth** models (different USB IDs)
- Windows and Linux (Chrome orders the axes differently there)

### Doesn't work for you?

[Open an issue](../../issues) with:

1. Your controller model, OS and browser version
2. The USB Product ID (*System Information → USB* on macOS)
3. A screenshot of `tools/raw-gamepad-test.html` while pressing each button
   and moving each stick and trigger

That's usually enough to add support by adjusting a few numbers in
`extension/remap.js`.

## Limitations

- Rumble is not supported.
- Native macOS games that use Apple's GameController framework (e.g. Apple
  Arcade) still won't see the controller — that needs a signed virtual HID
  driver.

## License

[MIT](LICENSE)
