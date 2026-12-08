import {
  Button,
  Caption1,
  Caption1Strong,
  Input,
  makeStyles,
  Text,
  Tooltip,
  tokens,
} from "@fluentui/react-components";
import { useState } from "react";
import { makeFfLine } from "../../model/defaults";
import { FORCE_FIELD_PRESETS, presetByKind } from "../../model/ff_presets";
import type { ForceFieldPlaceholders } from "../../model/types";
import { ChoiceField, useFormStyles } from "../form";
import { SettingsSection } from "../SettingsSection";

const PRESET_CHOICES = FORCE_FIELD_PRESETS.map((p) => ({
  value: p.kind,
  text: p.label,
}));

const useStyles = makeStyles({
  list: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  args: { flex: 1, minWidth: 0 },
  mono: { fontFamily: tokens.fontFamilyMonospace },
  kind: {
    fontFamily: tokens.fontFamilyMonospace,
    color: tokens.colorNeutralForeground1,
    whiteSpace: "nowrap",
  },
  addBar: {
    display: "flex",
    alignItems: "flex-end",
    gap: tokens.spacingHorizontalS,
  },
  pick: { flex: 1, minWidth: "160px" },
});

export function ForceFieldSection({
  value,
  onChange,
}: {
  value: ForceFieldPlaceholders;
  onChange: (next: ForceFieldPlaceholders) => void;
}) {
  const styles = useStyles();
  const form = useFormStyles();
  const [pick, setPick] = useState("pair_style");

  const addLine = () => {
    const preset = presetByKind(pick) ?? FORCE_FIELD_PRESETS[0];
    const text = preset.kind === "custom" ? "" : preset.text;
    onChange({
      ...value,
      lines: [...value.lines, makeFfLine({ text, kind: preset.kind })],
    });
  };

  const updateLine = (id: string, text: string) => {
    onChange({
      ...value,
      lines: value.lines.map((row) => (row.id === id ? { ...row, text } : row)),
    });
  };

  const removeLine = (id: string) => {
    onChange({
      ...value,
      lines: value.lines.filter((row) => row.id !== id),
    });
  };

  const commandArgs = (text: string, kind: string) => {
    const trimmed = text.trimStart();
    return trimmed.startsWith(kind) ? trimmed.slice(kind.length).trimStart() : trimmed;
  };

  return (
    <SettingsSection
      id="forcefield"
      title="Force field"
      description="Ordered LAMMPS force-field commands. Add pair, bonded, long-range, or custom commands in script order."
    >
      <Caption1Strong>Commands</Caption1Strong>
      {value.lines.length === 0 ? (
        <Caption1 className={form.hint}>No force-field commands yet.</Caption1>
      ) : (
        <div className={styles.list}>
          {value.lines.map((row) => (
            <div key={row.id} className={styles.row}>
              <Input
                appearance="underline"
                size="small"
                className={styles.args}
                input={{ className: styles.mono }}
                contentBefore={
                  row.kind === "custom" ? undefined : (
                    <Text size={200} className={styles.kind}>
                      {row.kind}
                    </Text>
                  )
                }
                value={commandArgs(row.text, row.kind)}
                placeholder={
                  row.kind === "custom" ? "custom LAMMPS line…" : "arguments…"
                }
                onChange={(_, data) =>
                  updateLine(
                    row.id,
                    row.kind === "custom"
                      ? data.value
                      : `${row.kind}     ${data.value}`,
                  )
                }
                aria-label={`Force-field line ${row.kind}`}
              />
              <Tooltip content="Remove line" relationship="label">
                <Button
                  size="small"
                  appearance="subtle"
                  onClick={() => removeLine(row.id)}
                >
                  ×
                </Button>
              </Tooltip>
            </div>
          ))}
        </div>
      )}

      <div className={styles.addBar}>
        <ChoiceField
          label="Force-field command"
          className={styles.pick}
          value={pick}
          options={PRESET_CHOICES}
          onChange={setPick}
        />
        <Button size="small" onClick={addLine}>
          Add
        </Button>
      </div>
    </SettingsSection>
  );
}
