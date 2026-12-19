import {
  Button,
  Checkbox,
  Field,
  makeStyles,
  SpinButton,
  type SpinButtonOnChangeData,
  Text,
  tokens,
} from "@fluentui/react-components";
import { CarbonTubeBuilder, TubeExtent } from "@molcrafts/molvis-core/molrs";
import {
  MolvisPlugin,
  type Molvis,
  type PluginAPI,
  stageEditMolecule,
} from "@molcrafts/molvis-plugin";
import { type FormEvent, useState } from "react";

import { PLUGIN_ID, PLUGIN_NAME, PLUGIN_VERSION } from "./version";

const useStyles = makeStyles({
  form: { display: "grid", rowGap: tokens.spacingVerticalM },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    columnGap: tokens.spacingHorizontalM,
    rowGap: tokens.spacingVerticalS,
  },
  wide: { gridColumn: "1 / -1" },
  status: { minHeight: tokens.lineHeightBase200, color: tokens.colorNeutralForeground3 },
  failed: { color: tokens.colorPaletteRedForeground1 },
});

/** The SpinButton's number: `value` while stepping, the typed text otherwise. */
function spinValue(data: SpinButtonOnChangeData, current: number): number {
  const next = data.value ?? Number(data.displayValue);
  return Number.isFinite(next) ? next : current;
}

interface NumberFieldProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly step: number;
  readonly onChange: (value: number) => void;
  readonly className?: string;
}

function NumberField({ label, value, min, step, onChange, className }: NumberFieldProps) {
  return (
    <Field label={label} size="small" className={className}>
      <SpinButton
        appearance="underline"
        size="small"
        min={min}
        step={step}
        value={value}
        onChange={(_, data) => onChange(spinValue(data, value))}
      />
    </Field>
  );
}

const CarbonTubePanel: React.FC<{ app: Molvis | null }> = ({ app }) => {
  const styles = useStyles();
  const [n, setN] = useState(6);
  const [m, setM] = useState(0);
  const [cells, setCells] = useState(2);
  const [bondLength, setBondLength] = useState(1.42);
  const [vacuum, setVacuum] = useState(10);
  const [periodic, setPeriodic] = useState(false);
  const [message, setMessage] = useState("Build a tube, then click the 3D canvas to place it.");
  const [failed, setFailed] = useState(false);

  const build = (event: FormEvent) => {
    event.preventDefault();
    if (!app) return;
    const builder = new CarbonTubeBuilder(n, m);
    try {
      builder.setExtent(TubeExtent.cells(cells));
      builder.setBondLength(bondLength);
      builder.setPeriodic(periodic);
      builder.setVacuum(vacuum);
      stageEditMolecule(app, builder.build());
      setFailed(false);
      setMessage("Tube ready — click the 3D canvas to place copies.");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      builder.free();
    }
  };

  return (
    <form className={styles.form} onSubmit={build}>
      <div className={styles.grid}>
        <NumberField label="n" value={n} min={0} step={1} onChange={setN} />
        <NumberField label="m" value={m} min={0} step={1} onChange={setM} />
        <NumberField label="Cells" value={cells} min={1} step={1} onChange={setCells} />
        <NumberField label="Bond (Å)" value={bondLength} min={0.1} step={0.01} onChange={setBondLength} />
        <NumberField
          label="Vacuum (Å)"
          value={vacuum}
          min={0}
          step={0.5}
          onChange={setVacuum}
          className={styles.wide}
        />
      </div>
      <Checkbox
        label="Periodic along the tube axis"
        checked={periodic}
        onChange={(_, data) => setPeriodic(data.checked === true)}
      />
      <Button type="submit" appearance="primary" size="small" disabled={!app}>
        Build and place
      </Button>
      <Text size={200} aria-live="polite" className={failed ? styles.failed : styles.status}>
        {message}
      </Text>
    </form>
  );
};

export function registerCarbonTubeBuilder(api: PluginAPI): void {
  api.modes.registerToolsPanel("edit", {
    id: "carbon-tube-builder",
    title: "Carbon tube",
    order: 100,
    render: CarbonTubePanel,
  });
}

class CarbonTubeBuilderPlugin extends MolvisPlugin {
  readonly id = PLUGIN_ID;
  readonly name = PLUGIN_NAME;
  readonly version = PLUGIN_VERSION;

  activate(api: PluginAPI) {
    registerCarbonTubeBuilder(api);
    api.log.info("carbon-tube-builder activate");
  }

  deactivate(api: PluginAPI) {
    api.log.info("carbon-tube-builder deactivate");
  }
}

export default new CarbonTubeBuilderPlugin();
