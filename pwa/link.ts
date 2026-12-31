import {
  lines,
  bleHeader,
  bleRoom,
  boostCommand,
  comfortRaw,
  telemetry,
  type State,
} from "./protocol";
export type Link = {
  close: () => void;
  comfort?: (temperature: number) => Promise<void>;
  boost?: (minutes: number) => Promise<void>;
  send?: (s: string) => Promise<void>;
};
type Data = (s: State) => void;
const uuid = (id: number) => `3bb4610${id}-9b26-48d0-81de-f4244bea2071`;
// A browser grant only skips the chooser. The controller checks the OS bond.
export async function knownController() {
  if (!navigator.bluetooth?.getDevices) return;
  try {
    const devices = (await navigator.bluetooth.getDevices()).filter(
      (d) => d.name === "VeetrAir",
    );
    if (devices.length === 1) return devices[0];
  } catch {
    // The device chooser still works when enumeration is unavailable.
  }
}

export async function ble(
  data: Data,
  lost: () => void,
  known?: BluetoothDevice,
): Promise<Link> {
  const device =
    known ??
    (await navigator.bluetooth.requestDevice({
      filters: [{ services: [uuid(0)] }],
    }));
  let closed = false;
  let timer: number | undefined;
  const disconnect = () => {
    if (!closed) {
      close();
      lost();
    }
  };
  function close() {
    closed = true;
    window.clearTimeout(timer);
    device.removeEventListener("gattserverdisconnected", disconnect);
    device.gatt?.disconnect();
  }
  try {
    const server = await device.gatt!.connect();
    const service = await server.getPrimaryService(uuid(0));
    const status = await service.getCharacteristic(uuid(1));
    const command = await service.getCharacteristic(uuid(2));
    const room = await service.getCharacteristic(uuid(3));
    async function refresh() {
      if (closed) throw Error("Disconnected");
      const { state, count } = bleHeader(await status.readValue());
      for (let i = 0; i < count; i++) {
        state.rooms.push(
          bleRoom(await room.readValue(), state.rooms.at(-1)?.room ?? 0),
        );
      }
      if (!closed) data(state);
    }
    // Some platforms reject the first encrypted read while the OS asks for a PIN.
    const started = Date.now();
    for (;;) {
      try {
        await refresh();
        break;
      } catch (e) {
        if (
          !server.connected ||
          Date.now() - started > 60000 ||
          !(e instanceof DOMException) ||
          !["NetworkError", "SecurityError", "NotSupportedError"].includes(
            e.name,
          )
        )
          throw e;
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
    }
    device.addEventListener("gattserverdisconnected", disconnect);
    let queue = Promise.resolve();
    function poll() {
      if (closed) return;
      timer = window.setTimeout(() => {
        queue = queue.then(refresh).then(poll).catch(disconnect);
      }, 5000);
    }
    poll();
    function write(bytes: Uint8Array<ArrayBuffer>) {
      const result = queue.then(async () => {
        if (closed) throw Error("Disconnected");
        await command.writeValueWithResponse(bytes);
        await refresh();
      });
      queue = result.catch(() => {});
      return result;
    }
    return {
      close,
      boost: (minutes) => write(boostCommand(minutes)),
      comfort: (temperature) =>
        write(Uint8Array.of(2, comfortRaw(temperature))),
    };
  } catch (e) {
    close();
    throw e;
  }
}
type Port = {
  open: (o: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
};
export async function usb(
  data: Data,
  lost: () => void,
  event: (s: string) => void,
): Promise<Link> {
  const serial = (
    navigator as Navigator & {
      serial: { requestPort: (o: object) => Promise<Port> };
    }
  ).serial;
  const port = await serial.requestPort({
    filters: [{ usbVendorId: 0x303a, usbProductId: 0x1001 }],
  });
  await port.open({ baudRate: 115200 });
  const reader = port.readable.getReader(),
    writer = port.writable.getWriter();
  let closed = false;
  const send = (s: string) => writer.write(new TextEncoder().encode(s + "\n"));
  const read = telemetry();
  const receive = lines((line) => {
    if (/^BLE [0-9]{6}$/.test(line)) return event(line);
    const s = read(line);
    if (s) data(s);
    else if (
      /^(pair\/unpair 120s|paired (room|button) \d+|slot unavailable|pair failed.*|PASE failed|labels (begin|end|failed)|label .+|api .+)$/.test(
        line,
      )
    )
      event(line);
  });
  const poll = () =>
    send("status").catch(() => reader.cancel().catch(() => {}));
  const timer = setInterval(poll, 5000);
  void poll();
  void send("labels").catch(() => reader.cancel().catch(() => {}));
  void send("clock " + Math.floor(Date.now() / 1000)).catch(() =>
    reader.cancel().catch(() => {}),
  );
  void (async () => {
    try {
      while (!closed) {
        const { value, done } = await reader.read();
        if (done) break;
        receive(value);
      }
    } catch {
    } finally {
      clearInterval(timer);
      reader.releaseLock();
      writer.releaseLock();
      await port.close().catch(() => {});
      if (!closed) lost();
    }
  })();
  return {
    send,
    comfort: (temperature) => send("comfort " + comfortRaw(temperature)),
    close() {
      closed = true;
      clearInterval(timer);
      void reader.cancel().catch(() => {});
    },
  };
}
