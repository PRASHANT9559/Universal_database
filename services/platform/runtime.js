// A fresh, non-WASI QuickJS VM per call. Only JSON crosses this boundary.
import { parentPort, workerData } from "node:worker_threads";
import { getQuickJS } from "quickjs-emscripten";

const { source, input, secrets, compileOnly } = workerData;
const vm = (await getQuickJS()).newContext();
vm.runtime.setMemoryLimit(12 * 1024 * 1024);
vm.runtime.setMaxStackSize(256 * 1024);
const deadline = Date.now() + 250;
vm.runtime.setInterruptHandler(() => Date.now() > deadline);
try {
  const program =
    '"use strict"; const handler = (' +
    source +
    '); if(typeof handler !== "function" || Object.prototype.toString.call(handler)!=="[object Function]")throw Error();' +
    (compileOnly ? ' "null"' : "const output=handler(" + JSON.stringify(input) + "," + JSON.stringify(secrets) + '); if(output && typeof output.then==="function")throw Error();JSON.stringify(output)');
  const result = vm.evalCode(program);
  if (result.error) {
    result.error.dispose();
    parentPort.postMessage({ status: Date.now() >= deadline ? "timeout" : "failed" });
  } else {
    const text = vm.getString(result.value);
    result.value.dispose();
    if (typeof text !== "string" || Buffer.byteLength(text) > 65536) throw Error();
    parentPort.postMessage({ status: "ok", output: JSON.parse(text) });
  }
} catch {
  parentPort.postMessage({ status: "failed" });
} finally {
  vm.dispose();
}
