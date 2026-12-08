import type { StartupScript } from "@molcrafts/playground-runtime";

/**
 * Connects molvis-python to the viewer on this page and imports `mv` and
 * `mp` into the console. After it, `mv.Stage()` returns the stage it
 * registers, and every stage call goes through `molvis.<method>` to the
 * page's RPC router.
 */
export const MOLVIS_STARTUP: StartupScript = {
  label: "molvis",
  source: [
    "import molpy as mp",
    "import molvis as mv",
    "from IPython import get_ipython",
    "from playground_kernel import rpc",
    "",
    'mv.Stage.from_inprocess(lambda method, params: rpc.call("molvis." + method, params))',
    "mv.load_ipython_extension(get_ipython())",
  ].join("\n"),
};
