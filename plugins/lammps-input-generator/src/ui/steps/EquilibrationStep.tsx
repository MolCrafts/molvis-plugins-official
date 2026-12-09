import {
  Body1Strong,
  Button,
  Caption1,
  Caption1Strong,
  makeStyles,
  Tooltip,
  tokens,
} from "@fluentui/react-components";
import { useState } from "react";
import { defaultTempPoint } from "../../model/defaults";
import type { Ensemble, LammpsUnits, TempControlPoint, Thermostat } from "../../model/types";
import { ChoiceField, IntField, NumberField, TextField, optionalNumber, useFormStyles } from "../form";
import { TempScheduleChart } from "../TempScheduleChart";

const ENSEMBLES: { value: Ensemble; text: string }[] = [
  { value: "nve", text: "NVE — Energy conserving" },
  { value: "nvt", text: "NVT — Temperature controlled" },
  { value: "npt", text: "NPT — Temperature + pressure" },
];
const THERMOSTATS: Thermostat[] = ["nose-hoover", "langevin", "berendsen"];
const STRIDE = 50_000;

const useStyles = makeStyles({
  card: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    paddingTop: tokens.spacingVerticalS,
    marginBottom: tokens.spacingVerticalXS,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  head: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  ensemble: { maxWidth: "300px" },
  toolbar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalM,
  },
  add: { alignSelf: "flex-start" },
});

export function EquilibrationStep({ tempPoints, units, onChange }: { tempPoints: TempControlPoint[]; units: LammpsUnits; onChange: (next: TempControlPoint[]) => void }) {
  const styles = useStyles();
  const form = useFormStyles();
  const [playToken, setPlayToken] = useState(0);
  const update = (index: number, patch: Partial<TempControlPoint>) => onChange(tempPoints.map((point, i) => i === index ? { ...point, ...patch } : point));
  const remove = (index: number) => tempPoints.length > 2 && onChange(tempPoints.filter((_, i) => i !== index));
  const addPoint = () => {
    const last = tempPoints.at(-1);
    onChange([...tempPoints, defaultTempPoint(units, {
      name: `Stage ${tempPoints.length}`,
      step: (last?.step ?? 0) + STRIDE,
      temperature: last?.temperature,
      ensemble: "nvt",
    })]);
  };

  return (
    <div className={form.stack}>
      <Caption1 className={form.hint}>The first point sets the initial temperature. Each following row defines one run stage.</Caption1>

      <div className={styles.card}>
        <div className={styles.head}>
          <Body1Strong>Initial state</Body1Strong>
          <Caption1 className={form.hint}>step 0</Caption1>
        </div>
        <div className={form.grid2}>
          <TextField label="Label" value={tempPoints[0]?.name ?? ""} onChange={(name) => update(0, { name })} />
          <NumberField label="Temperature" value={tempPoints[0]?.temperature ?? 0} onChange={(raw) => update(0, { temperature: Number(raw) })} />
        </div>
      </div>

      {tempPoints.slice(1).map((point, offset) => {
        const index = offset + 1;
        const previous = tempPoints[index - 1];
        return (
          <div key={point.id} className={styles.card}>
            <div className={styles.head}>
              <Body1Strong>Stage {index}</Body1Strong>
              <Tooltip content={`Remove stage ${index}`} relationship="label">
                <Button
                  size="small"
                  appearance="subtle"
                  disabled={tempPoints.length <= 2}
                  onClick={() => remove(index)}
                >
                  ×
                </Button>
              </Tooltip>
            </div>

            <ChoiceField
              label="1. Ensemble"
              className={styles.ensemble}
              value={point.ensemble}
              options={ENSEMBLES}
              onChange={(value) => update(index, { ensemble: value as Ensemble })}
            />

            <div className={form.grid3}>
              <TextField label="Label" value={point.name ?? ""} onChange={(name) => update(index, { name })} />
              <IntField label="End step" min={previous.step} value={point.step} onChange={(step) => update(index, { step })} />
              <NumberField label="Target temperature" value={point.temperature} onChange={(raw) => update(index, { temperature: Number(raw) })} />
            </div>

            {point.ensemble !== "nve" ? (
              <div className={form.detailPanel}>
                <Caption1 className={form.hint}>2. Temperature control</Caption1>
                <div className={form.grid3}>
                  <ChoiceField
                    label="Thermostat"
                    value={point.thermostat ?? "nose-hoover"}
                    options={THERMOSTATS}
                    onChange={(value) => update(index, { thermostat: value as Thermostat })}
                  />
                  <NumberField label="Tdamp" value={point.tdamp ?? ""} onChange={(raw) => update(index, { tdamp: optionalNumber(raw) })} />
                  {point.thermostat === "langevin" ? (
                    <NumberField label="Random seed" value={point.langevinSeed ?? ""} onChange={(raw) => update(index, { langevinSeed: Number(raw) })} />
                  ) : <div />}
                </div>
              </div>
            ) : null}

            {point.ensemble === "npt" ? (
              <div className={form.detailPanel}>
                <Caption1 className={form.hint}>3. Isotropic pressure control</Caption1>
                <div className={form.grid3}>
                  <NumberField label="Start pressure" value={point.pStart ?? 1} onChange={(raw) => update(index, { pStart: Number(raw) })} />
                  <NumberField label="Target pressure" value={point.pStop ?? point.pStart ?? 1} onChange={(raw) => update(index, { pStop: Number(raw) })} />
                  <NumberField label="Pdamp" value={point.pdamp ?? ""} onChange={(raw) => update(index, { pdamp: optionalNumber(raw) })} />
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
      <Button size="small" className={styles.add} onClick={addPoint}>Add stage</Button>
      <div className={styles.toolbar}>
        <Caption1Strong>Temperature schedule</Caption1Strong>
        <Button size="small" appearance="subtle" onClick={() => setPlayToken((n) => n + 1)}>Play</Button>
      </div>
      <TempScheduleChart tempPoints={tempPoints} playToken={playToken} />
    </div>
  );
}
