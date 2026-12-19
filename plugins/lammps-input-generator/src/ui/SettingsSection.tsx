import {
  Body1Strong,
  Caption1,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components";
import type { ReactNode } from "react";
import { useFormStyles } from "./form";

const useStyles = makeStyles({
  wrap: {
    paddingBlock: tokens.spacingVerticalL,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  last: {
    paddingBottom: tokens.spacingVerticalXS,
    borderBottom: "none",
  },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  header: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXXS,
  },
  title: { margin: 0 },
  description: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
  },
});

/** One titled block of the wizard; the rail scrolls to it by `id`. */
export function SettingsSection({
  id,
  title,
  description,
  children,
  last = false,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  last?: boolean;
}) {
  const styles = useStyles();
  const form = useFormStyles();
  return (
    <div
      className={mergeClasses(styles.wrap, last && styles.last)}
      data-settings-section={id}
    >
      <section className={styles.section} id={id}>
        <header className={styles.header}>
          <Body1Strong as="h3" className={styles.title}>
            {title}
          </Body1Strong>
          {description ? (
            <Caption1 as="p" className={styles.description}>
              {description}
            </Caption1>
          ) : null}
        </header>
        <div className={form.stack}>{children}</div>
      </section>
    </div>
  );
}
