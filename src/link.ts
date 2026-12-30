import { lines, parseState, status, type State } from "./protocol";
export type Link = { close: () => void; send?: (s: string) => Promise<void> };
type Data = (s: State) => void;
// Adapted from Veetr BLEContext. Air has a separate, read-only GATT profile.
const serviceUuid = "3bb46100-9b26-48d0-81de-f4244bea2071";
const stateUuid = "3bb46101-9b26-48d0-81de-f4244bea2071";
export async function ble(data: Data, lost: () => void): Promise<Link> {
  const device = await navigator.bluetooth.requestDevice({
    filters: [{ services: [serviceUuid] }],
  });
  const close = () => {
    device.removeEventListener("gattserverdisconnected", lost);
    device.gatt?.disconnect();
  };
  try {
    const server = await device.gatt!.connect();
    const service = await server.getPrimaryService(serviceUuid);
    const sensor = await service.getCharacteristic(stateUuid);
    const receive = lines((s) => data(parseState(s)));
    sensor.addEventListener("characteristicvaluechanged", (e) => {
      const v = (e.target as BluetoothRemoteGATTCharacteristic).value!;
      try {
        receive(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
      } catch {
        close();
        lost();
      }
    });
    device.addEventListener("gattserverdisconnected", lost);
    await sensor.startNotifications();
    return { close };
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
  const receive = lines((line) => {
    const s = status(line);
    if (s) data(s);
    else if (
      /^(pair\/unpair 120s|paired (room|button) \d+|slot unavailable|pair failed.*|PASE failed)$/.test(
        line,
      )
    )
      event(line);
  });
  const poll = () =>
    send("status").catch(() => reader.cancel().catch(() => {}));
  const timer = setInterval(poll, 5000);
  void poll();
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
    close() {
      closed = true;
      clearInterval(timer);
      void reader.cancel().catch(() => {});
    },
  };
}
