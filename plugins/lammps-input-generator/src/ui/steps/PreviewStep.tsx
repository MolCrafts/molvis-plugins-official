import {
  Button,
  makeStyles,
  Text,
  tokens,
} from "@fluentui/react-components";

const useStyles = makeStyles({
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: tokens.spacingHorizontalXS,
    marginBottom: tokens.spacingVerticalSNudge,
  },
  script: {
    display: "block",
    margin: 0,
    padding: tokens.spacingHorizontalM,
    maxHeight: "420px",
    overflow: "auto",
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase300,
    whiteSpace: "pre",
  },
});

export function PreviewStep({
  script,
  onCopy,
  onDownload,
}: {
  script: string;
  onCopy: () => void;
  onDownload: () => void;
}) {
  const styles = useStyles();
  return (
    <div>
      <div className={styles.actions}>
        <Button size="small" appearance="subtle" onClick={onCopy}>
          Copy script
        </Button>
        <Button size="small" appearance="subtle" onClick={onDownload}>
          Download in.eq
        </Button>
      </div>
      <Text as="pre" className={styles.script}>
        {script}
      </Text>
    </div>
  );
}
