/** The notebook a first visit starts with: drive the viewer from Python. */

const cell = (cell_type: "markdown" | "code", source: string) =>
  cell_type === "code"
    ? { cell_type, metadata: {}, source, outputs: [], execution_count: null }
    : { cell_type, metadata: {}, source };

export const EXAMPLE_PATH = "molvis.ipynb";

export const EXAMPLE_NOTEBOOK = JSON.stringify({
  nbformat: 4,
  nbformat_minor: 5,
  metadata: { kernelspec: { name: "python3", display_name: "Python (Pyodide)", language: "python" } },
  cells: [
    cell(
      "markdown",
      "# MolVis from Python\n\n`mv.Stage()` is the viewer above. Every call on it goes to the viewer directly, in this browser tab.",
    ),
    cell(
      "code",
      [
        "import molpy as mp",
        "import molvis as mv",
        "",
        'caffeine = mp.io.smiles.read_smiles("CN1C=NC2=C1C(=O)N(C(=O)N2C)C").to_atomistic()',
        "mol, report = mp.conformer.Conformer(seed=7).generate(caffeine)",
        "",
        "stage = mv.Stage()",
        "stage.clear()",
        "stage.draw_frame(mol)",
        "stage.commit()",
        "stage.camera.fit();",
      ].join("\n"),
    ),
    cell("markdown", "`%%mv.demo` runs a cell one statement at a time, with a pause between steps. Interrupt stops it."),
    cell(
      "code",
      ["%%mv.demo delay=0.5", "for style in stage.STYLE:", '    print("style:", style)', "    stage.set_style(style)"].join("\n"),
    ),
  ],
});
