import {
  Caption1,
  Dropdown,
  Label,
  makeStyles,
  Option,
  tokens,
  useId,
} from "@fluentui/react-components";
import { withUnits } from "../../model/defaults";
import type { BoundaryFlag, InitConfig, LammpsUnits } from "../../model/types";
import { UNIT_SYSTEM_DEFAULTS, unitDefaults } from "../../model/unit_systems";
import { ChoiceField, NumberField, TextField } from "../form";
import { SettingsSection } from "../SettingsSection";

const UNITS = Object.keys(UNIT_SYSTEM_DEFAULTS) as LammpsUnits[];
const BOUNDARY: BoundaryFlag[] = ["p", "f", "s", "m"];
const AXES = ["x", "y", "z"] as const;

const useStyles = makeStyles({
  boundary: {
    display: "grid",
    // Same label column as a horizontal Fluent Field.
    gridTemplateColumns: "33% 1fr",
    alignItems: "center",
  },
  axes: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
  },
  axis: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    color: tokens.colorNeutralForeground3,
  },
  flag: { minWidth: "64px", width: "64px" },
});

export function SystemSection({
  value,
  onChange,
}: {
  value: InitConfig;
  onChange: (next: InitConfig) => void;
}) {
  const styles = useStyles();
  const boundaryLabel = useId("boundary");
  const set = <K extends keyof InitConfig>(key: K, v: InitConfig[K]) => {
    onChange({ ...value, [key]: v });
  };

  const units = unitDefaults(value.units);

  return (
    <SettingsSection
      id="system"
      title="System"
      description="Global units, atom style, box boundary, topology file, and MD timestep."
    >
      <ChoiceField
        label="Units"
        orientation="horizontal"
        value={value.units}
        options={UNITS}
        // Switching unit system re-derives timestep and neighbor skin:
        // those numbers do not carry over (1.0 is 1 fs under `real` but
        // 1 ps under `metal`).
        onChange={(next) => onChange(withUnits(value, next as LammpsUnits))}
      />
      <TextField
        label="Atom style"
        orientation="horizontal"
        value={value.atomStyle}
        onChange={(atomStyle) => set("atomStyle", atomStyle)}
      />
      <TextField
        label="Data file"
        orientation="horizontal"
        value={value.dataFile}
        onChange={(dataFile) => set("dataFile", dataFile)}
      />
      <div role="group" aria-labelledby={boundaryLabel} className={styles.boundary}>
        <Label id={boundaryLabel} size="small">
          Boundary
        </Label>
        <div className={styles.axes}>
          {AXES.map((axis, i) => (
            <span key={axis} className={styles.axis}>
              <Caption1 aria-hidden>{axis}</Caption1>
              <Dropdown
                appearance="underline"
                size="small"
                className={styles.flag}
                aria-label={`${axis} boundary`}
                value={value.boundary[i]}
                selectedOptions={[value.boundary[i]]}
                onOptionSelect={(_, data) => {
                  if (data.optionValue === undefined) return;
                  const next = [...value.boundary] as InitConfig["boundary"];
                  next[i] = data.optionValue as BoundaryFlag;
                  set("boundary", next);
                }}
              >
                {BOUNDARY.map((b) => (
                  <Option key={b} value={b}>
                    {b}
                  </Option>
                ))}
              </Dropdown>
            </span>
          ))}
        </div>
      </div>
      <NumberField
        label="Timestep"
        orientation="horizontal"
        unit={units.timeUnit}
        value={value.timestep}
        onChange={(raw) => set("timestep", Number(raw))}
      />
    </SettingsSection>
  );
}
