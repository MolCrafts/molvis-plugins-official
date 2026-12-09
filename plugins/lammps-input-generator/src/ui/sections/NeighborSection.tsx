import {
  Caption1Strong,
  Checkbox,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import type { InitConfig, NeighborStyle } from "../../model/types";
import { ChoiceField, IntField, NumberField, useFormStyles } from "../form";
import { SettingsSection } from "../SettingsSection";

const STYLES: NeighborStyle[] = ["bin", "nsq", "multi"];

const useStyles = makeStyles({
  toggles: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: tokens.spacingVerticalXXS,
  },
});

export function NeighborSection({ value, onChange }: { value: InitConfig; onChange: (next: InitConfig) => void }) {
  const styles = useStyles();
  const form = useFormStyles();
  const n = value.neighbor!;
  const set = <K extends keyof typeof n>(key: K, next: (typeof n)[K]) =>
    onChange({ ...value, neighbor: { ...n, [key]: next } });
  const delayInvalid = n.every < 1 || n.delay < 0 || n.delay % n.every !== 0;
  const pageInvalid = n.one < 1 || n.page < n.one * 10;

  return (
    <SettingsSection
      id="neighbor"
      title="Neighbor list"
      description="Build method, skin distance, rebuild policy, and neighbor storage limits. LAMMPS defaults are shown explicitly."
    >
      <div className={form.grid2}>
        <ChoiceField
          label="Build style"
          value={n.style}
          options={STYLES}
          onChange={(v) => set("style", v as NeighborStyle)}
        />
        <NumberField
          label="Skin distance"
          min={0}
          value={n.skin}
          onChange={(raw) => set("skin", Number(raw))}
        />
      </div>

      <div className={form.subsection}>
        <Caption1Strong>Rebuild policy</Caption1Strong>
        <div className={form.grid3}>
          <IntField label="Every" min={1} value={n.every} onChange={(v) => set("every", v)} />
          <IntField
            label="Delay"
            min={0}
            value={n.delay}
            onChange={(v) => set("delay", v)}
            validationMessage={
              delayInvalid ? "Delay must be a non-negative multiple of Every." : undefined
            }
          />
          <div className={styles.toggles}>
            <Checkbox
              label="Check displacement"
              checked={n.check}
              onChange={(_, data) => set("check", data.checked === true)}
            />
            <Checkbox
              label="Build once"
              checked={n.once}
              onChange={(_, data) => set("once", data.checked === true)}
            />
          </div>
        </div>
      </div>

      <div className={form.subsection}>
        <Caption1Strong>Storage & bins</Caption1Strong>
        <div className={form.grid3}>
          <IntField
            label="Page"
            min={1}
            value={n.page}
            onChange={(v) => set("page", v)}
            validationMessage={pageInvalid ? "Page must be at least 10 × One." : undefined}
          />
          <IntField label="One" min={1} value={n.one} onChange={(v) => set("one", v)} />
          <NumberField
            label="Bin size (0 = auto)"
            min={0}
            value={n.binsize}
            onChange={(raw) => set("binsize", Number(raw))}
          />
        </div>
      </div>
    </SettingsSection>
  );
}
