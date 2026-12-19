/**
 * Labelled Fluent fields shared by every wizard section, plus the few layout
 * classes the sections have in common.
 *
 * Each field is a `Field` around one control at this dialog's density
 * (`size="small"`, underline appearance). Numeric direct entry uses a number
 * `Input`; integer counts that users step through use `SpinButton`.
 */
import {
  Dropdown,
  Field,
  Input,
  makeStyles,
  Option,
  SpinButton,
  type SpinButtonOnChangeData,
  tokens,
} from "@fluentui/react-components";

export const useFormStyles = makeStyles({
  stack: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  grid2: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    columnGap: tokens.spacingHorizontalM,
    rowGap: tokens.spacingVerticalS,
  },
  grid3: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    columnGap: tokens.spacingHorizontalM,
    rowGap: tokens.spacingVerticalS,
  },
  /** A titled group inside a section, separated by a hairline. */
  subsection: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    paddingTop: tokens.spacingVerticalS,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  /** Conditional parameters revealed by a choice above them. */
  detailPanel: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    marginTop: tokens.spacingVerticalXS,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderLeft: `${tokens.strokeWidthThick} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  hint: { color: tokens.colorNeutralForeground3 },
  fullRow: { gridColumn: "1 / -1" },
});

const useFieldStyles = makeStyles({
  // Fluent's Dropdown defaults to a 250px minimum, wider than a grid cell here.
  dropdown: { minWidth: 0 },
});

interface FieldShellProps {
  label: string;
  className?: string;
  orientation?: "horizontal" | "vertical";
  validationMessage?: string;
}

function shell({ label, className, orientation, validationMessage }: FieldShellProps) {
  return {
    label,
    className,
    orientation,
    size: "small" as const,
    validationState: validationMessage ? ("error" as const) : undefined,
    validationMessage,
  };
}

/** Free-text field. */
export function TextField({
  value,
  onChange,
  placeholder,
  ...field
}: FieldShellProps & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <Field {...shell(field)}>
      <Input
        appearance="underline"
        size="small"
        value={value}
        placeholder={placeholder}
        onChange={(_, data) => onChange(data.value)}
      />
    </Field>
  );
}

/**
 * Numeric direct entry. Reports the raw text, exactly as the number input
 * holds it, so each caller decides how an empty field maps to its model
 * (`Number("")` for a required value, `undefined` for an optional one).
 */
export function NumberField({
  value,
  onChange,
  placeholder,
  min,
  unit,
  ...field
}: FieldShellProps & {
  value: number | "";
  onChange: (raw: string) => void;
  placeholder?: string;
  min?: number;
  /** Unit shown inside the field, after the value. */
  unit?: string;
}) {
  return (
    <Field {...shell(field)}>
      <Input
        appearance="underline"
        size="small"
        type="number"
        step="any"
        min={min}
        value={String(value)}
        placeholder={placeholder}
        contentAfter={unit}
        onChange={(_, data) => onChange(data.value)}
      />
    </Field>
  );
}

/** A number field's text for an optional value: `""` leaves it unset. */
export function optionalNumber(raw: string): number | undefined {
  return raw === "" ? undefined : Number(raw);
}

/** The SpinButton's number: `value` while stepping, the typed text otherwise. */
function spinValue(data: SpinButtonOnChangeData): number {
  return data.value ?? Number(data.displayValue ?? Number.NaN);
}

/** Integer count the user steps through. */
export function IntField({
  value,
  onChange,
  min,
  ...field
}: FieldShellProps & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
}) {
  return (
    <Field {...shell(field)}>
      <SpinButton
        appearance="underline"
        size="small"
        min={min}
        value={value}
        onChange={(_, data) => {
          const next = spinValue(data);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </Field>
  );
}

export interface Choice {
  value: string;
  text: string;
}

/** Single choice from a fixed list. Plain strings are their own label. */
export function ChoiceField({
  value,
  options,
  onChange,
  ...field
}: FieldShellProps & {
  value: string;
  options: readonly (string | Choice)[];
  onChange: (value: string) => void;
}) {
  const styles = useFieldStyles();
  const choices = options.map((o) =>
    typeof o === "string" ? { value: o, text: o } : o,
  );
  const selected = choices.find((c) => c.value === value);
  return (
    <Field {...shell(field)}>
      <Dropdown
        appearance="underline"
        size="small"
        className={styles.dropdown}
        value={selected?.text ?? value}
        selectedOptions={[value]}
        onOptionSelect={(_, data) => {
          if (data.optionValue !== undefined) onChange(data.optionValue);
        }}
      >
        {choices.map((c) => (
          <Option key={c.value} value={c.value}>
            {c.text}
          </Option>
        ))}
      </Dropdown>
    </Field>
  );
}
