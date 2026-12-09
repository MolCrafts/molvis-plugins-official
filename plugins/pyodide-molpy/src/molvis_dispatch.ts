import type { RpcParams } from "@molcrafts/playground-runtime";

/** The part of the MolVis `RPCRouter` this plugin calls. */
export interface MolvisRouter {
  execute(request: unknown): Promise<{
    content: { result?: unknown; error?: { code: number; message: string; data?: unknown } };
    buffers?: ArrayBuffer[];
  }>;
}

/**
 * Answers `molvis.<method>` calls from Python with the MolVis RPC catalog,
 * the same methods molvis-python sends over its WebSocket.
 *
 * Mount it on the playground router: `rpc.mount("molvis", dispatch.call)`.
 */
export class MolvisDispatch {
  private readonly router: MolvisRouter;
  private nextId = 1;

  constructor(router: MolvisRouter) {
    this.router = router;
  }

  /** Run one catalog method; its result, or the router's error thrown. */
  readonly call = async (method: string, params: RpcParams): Promise<unknown> => {
    const id = this.nextId++;
    const { content, buffers } = await this.router.execute({ jsonrpc: "2.0", id, method, params });
    if (content.error) {
      // The router's message as is, as molvis-python gets it over the WebSocket.
      const detail = content.error.data === undefined ? "" : ` ${JSON.stringify(content.error.data)}`;
      throw new Error(`${content.error.message}${detail}`);
    }
    // The reply to Python carries one value; binary buffers would be lost.
    if (buffers && buffers.length > 0) {
      throw new Error(`${method} answers with ${buffers.length} binary buffer(s), which the in-page kernel cannot receive`);
    }
    return content.result ?? null;
  };
}
