import {
  makeStyles,
  Switch,
  tokens,
} from "@fluentui/react-components";
import type { OutputConfig } from "../../model/types";
import { IntField, TextField, useFormStyles } from "../form";

const useStyles = makeStyles({
  block: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    marginBottom: tokens.spacingVerticalM,
  },
  row: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
    gap: tokens.spacingHorizontalM,
  },
});

export function OutputStep({
  value,
  onChange,
}: {
  value: OutputConfig;
  onChange: (next: OutputConfig) => void;
}) {
  const styles = useStyles();
  const form = useFormStyles();
  const dump = value.dump;
  const restart = value.restart;
  const writeOn = value.writeData != null;

  return (
    <div>
      <section className={styles.block}>
        <Switch
          label="Dump trajectory"
          checked={dump != null}
          onChange={(_, data) =>
            onChange({
              ...value,
              dump: data.checked
                ? {
                    every: 1000,
                    path: "dump.eq.lammpstrj",
                    style: "custom id type x y z",
                  }
                : null,
            })
          }
        />
        {dump && (
          <div className={styles.row}>
            <IntField
              label="Every"
              value={dump.every}
              onChange={(every) => onChange({ ...value, dump: { ...dump, every } })}
            />
            <TextField
              label="Path"
              value={dump.path}
              onChange={(path) => onChange({ ...value, dump: { ...dump, path } })}
            />
            <TextField
              label="Style args (after group)"
              className={form.fullRow}
              value={dump.style}
              onChange={(style) => onChange({ ...value, dump: { ...dump, style } })}
            />
          </div>
        )}
      </section>

      <section className={styles.block}>
        <Switch
          label="Restart files"
          checked={restart != null}
          onChange={(_, data) =>
            onChange({
              ...value,
              restart: data.checked ? { every: 10_000, path: "restart.eq" } : null,
            })
          }
        />
        {restart && (
          <div className={styles.row}>
            <IntField
              label="Every"
              value={restart.every}
              onChange={(every) => onChange({ ...value, restart: { ...restart, every } })}
            />
            <TextField
              label="Path prefix"
              value={restart.path}
              onChange={(path) => onChange({ ...value, restart: { ...restart, path } })}
            />
          </div>
        )}
      </section>

      <section className={styles.block}>
        <Switch
          label="write_data at end"
          checked={writeOn}
          onChange={(_, data) =>
            onChange({ ...value, writeData: data.checked ? "data.eq.lmp" : null })
          }
        />
        {writeOn && (
          <TextField
            label="Path"
            value={value.writeData ?? ""}
            onChange={(writeData) => onChange({ ...value, writeData })}
          />
        )}
      </section>
    </div>
  );
}
