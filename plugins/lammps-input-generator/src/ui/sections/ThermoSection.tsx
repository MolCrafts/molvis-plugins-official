import type { InitConfig } from "../../model/types";
import { ChoiceField, IntField, TextField, useFormStyles } from "../form";
import { SettingsSection } from "../SettingsSection";

const THERMO_STYLES = ["custom", "one", "multi", "yaml"];

export function ThermoSection({
  value,
  onChange,
}: {
  value: InitConfig;
  onChange: (next: InitConfig) => void;
}) {
  const form = useFormStyles();
  const [style, ...args] = value.thermoStyle.trim().split(/\s+/);
  const setStyle = (next: string) => onChange({
    ...value,
    thermoStyle: next === "custom"
      ? `custom ${args.length > 0 ? args.join(" ") : "step temp pe ke etotal press vol"}`
      : next,
  });

  return (
    <SettingsSection
      id="thermo"
      title="Thermo"
      description="Thermodynamic output interval and style (thermo / thermo_style)."
    >
      <div className={form.grid2}>
        <ChoiceField
          label="Style"
          value={style || "custom"}
          options={THERMO_STYLES}
          onChange={setStyle}
        />
        <IntField
          label="Output every"
          min={1}
          value={value.thermoEvery}
          onChange={(thermoEvery) => onChange({ ...value, thermoEvery })}
        />
      </div>
      {style === "custom" ? (
        <TextField
          label="Keywords"
          value={args.join(" ")}
          onChange={(keywords) => onChange({ ...value, thermoStyle: `custom ${keywords}` })}
        />
      ) : null}
    </SettingsSection>
  );
}
