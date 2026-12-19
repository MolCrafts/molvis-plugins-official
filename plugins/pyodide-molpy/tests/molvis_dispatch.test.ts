import { describe, expect, it } from "@rstest/core";

import { MolvisDispatch, type MolvisRouter } from "../src/molvis_dispatch";

type Envelope = Awaited<ReturnType<MolvisRouter["execute"]>>;

function routerAnswering(envelope: Envelope) {
  const requests: unknown[] = [];
  const router: MolvisRouter = {
    execute: async (request) => {
      requests.push(request);
      return envelope;
    },
  };
  return { router, requests };
}

describe("MolvisDispatch.call", () => {
  it("sends a JSON-RPC request per call and returns its result", async () => {
    const { router, requests } = routerAnswering({ content: { result: { alpha: 1 } } });
    const dispatch = new MolvisDispatch(router);
    await expect(dispatch.call("camera.get_pose", {})).resolves.toEqual({ alpha: 1 });
    await dispatch.call("camera.set_pose", { alpha: 2 });
    expect(requests).toEqual([
      { jsonrpc: "2.0", id: 1, method: "camera.get_pose", params: {} },
      { jsonrpc: "2.0", id: 2, method: "camera.set_pose", params: { alpha: 2 } },
    ]);
  });

  it("answers null for a void command", async () => {
    const { router } = routerAnswering({ content: {} });
    await expect(new MolvisDispatch(router).call("scene.clear", {})).resolves.toBeNull();
  });

  it("throws the router's error message and its data", async () => {
    const { router } = routerAnswering({
      content: { error: { code: -32602, message: "camera.set_pose: bad alpha", data: { problems: ["alpha"] } } },
    });
    const call = new MolvisDispatch(router).call("camera.set_pose", {});
    await expect(call).rejects.toThrow(/^camera\.set_pose: bad alpha \{"problems":\["alpha"\]\}$/);
  });

  it("refuses a result whose binary buffers Python would not receive", async () => {
    const { router } = routerAnswering({ content: { result: { n: 1 } }, buffers: [new ArrayBuffer(4)] });
    await expect(new MolvisDispatch(router).call("snapshot.take", {})).rejects.toThrow("1 binary buffer(s)");
  });
});
