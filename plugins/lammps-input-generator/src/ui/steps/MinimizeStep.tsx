import {
  Caption1,
  makeStyles,
  Switch,
  Text,
  tokens,
} from "@fluentui/react-components";
import { defaultMinimize } from "../../model/defaults";
import type { MinimizeConfig } from "../../model/types";
import { ChoiceField, IntField, NumberField, optionalNumber, useFormStyles } from "../form";

const MIN_STYLES = ["cg", "hftn", "sd", "quickmin", "fire"];
const NORMS = ["two", "max", "inf"];
const FIRE_INTEGRATORS = ["eulerimplicit", "verlet", "leapfrog"];

const useStyles = makeStyles({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(5, minmax(88px, 1fr))",
    gap: tokens.spacingHorizontalS,
  },
  tmax: { maxWidth: "160px" },
});

export function MinimizeStep({
  value,
  onChange,
}: {
  value: MinimizeConfig | null;
  onChange: (next: MinimizeConfig | null) => void;
}) {
  const styles = useStyles();
  const form = useFormStyles();
  const enabled = value != null;
  const m = value ?? defaultMinimize();

  return (
    <div className={form.stack}>
      <Switch
        label="Run energy minimization before equilibration"
        checked={enabled}
        onChange={(_, data) => onChange(data.checked ? defaultMinimize() : null)}
      />
      {enabled && (
        <>
          <Caption1 className={form.hint}>
            Emits <Text font="monospace" size={200}>min_style</Text> +{" "}
            <Text font="monospace" size={200}>minimize</Text> before eq stages.
          </Caption1>
          <div className={styles.grid}>
            <ChoiceField
              label="min_style"
              value={m.minStyle}
              options={MIN_STYLES}
              onChange={(minStyle) => onChange({ ...m, minStyle })}
            />
            <NumberField
              label="etol"
              value={m.etol}
              onChange={(raw) => onChange({ ...m, etol: Number(raw) })}
            />
            <NumberField
              label="ftol"
              value={m.ftol}
              onChange={(raw) => onChange({ ...m, ftol: Number(raw) })}
            />
            <IntField
              label="maxiter"
              value={m.maxiter}
              onChange={(maxiter) => onChange({ ...m, maxiter })}
            />
            <IntField
              label="maxeval"
              value={m.maxeval}
              onChange={(maxeval) => onChange({ ...m, maxeval })}
            />
          </div>
          {m.minStyle !== "hftn" ? (
            <div className={form.detailPanel}>
              <Caption1 className={form.hint}>Style parameters (min_modify)</Caption1>
              <div className={form.grid3}>
                <NumberField
                  label="dmax"
                  placeholder="LAMMPS default"
                  value={m.dmax ?? ""}
                  onChange={(raw) => onChange({ ...m, dmax: optionalNumber(raw) })}
                />
                <ChoiceField
                  label="Force norm"
                  value={m.norm ?? "two"}
                  options={NORMS}
                  onChange={(norm) =>
                    onChange({ ...m, norm: norm as MinimizeConfig["norm"] })
                  }
                />
                {m.minStyle === "fire" ? (
                  <ChoiceField
                    label="Integrator"
                    value={m.fireIntegrator ?? "eulerimplicit"}
                    options={FIRE_INTEGRATORS}
                    onChange={(fireIntegrator) =>
                      onChange({
                        ...m,
                        fireIntegrator: fireIntegrator as MinimizeConfig["fireIntegrator"],
                      })
                    }
                  />
                ) : (
                  <div />
                )}
              </div>
              {m.minStyle === "fire" ? (
                <NumberField
                  label="Maximum adaptive timestep (tmax)"
                  className={styles.tmax}
                  placeholder="10"
                  value={m.fireTmax ?? ""}
                  onChange={(raw) => onChange({ ...m, fireTmax: optionalNumber(raw) })}
                />
              ) : null}
            </div>
          ) : (
            <Caption1 className={form.hint}>HFTN is not affected by min_modify.</Caption1>
          )}
        </>
      )}
    </div>
  );
}
