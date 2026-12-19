import {
  makeStyles,
  Tab,
  TabList,
  tokens,
} from "@fluentui/react-components";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { generateLammpsEqInput } from "../generate/generate";
import {
  defaultConfig,
  normalizeConfig,
} from "../model/defaults";
import type { LammpsEqConfig } from "../model/types";
import type { PluginStorage } from "@molcrafts/molvis-plugin";
import {
  DEFAULT_SCRIPT_FILENAME,
  STORAGE_KEY,
} from "../version";
import { ForceFieldSection } from "./sections/ForceFieldSection";
import { NeighborSection } from "./sections/NeighborSection";
import { SystemSection } from "./sections/SystemSection";
import { ThermoSection } from "./sections/ThermoSection";
import { EquilibrationStep } from "./steps/EquilibrationStep";
import { MinimizeStep } from "./steps/MinimizeStep";
import { OutputStep } from "./steps/OutputStep";
import { PreviewStep } from "./steps/PreviewStep";
import { SettingsSection } from "./SettingsSection";

const CATEGORIES = [
  { id: "system", label: "System" },
  { id: "forcefield", label: "Force field" },
  { id: "neighbor", label: "Neighbor" },
  { id: "thermo", label: "Thermo" },
  { id: "minimize", label: "Minimize" },
  { id: "equilibration", label: "Equilibration" },
  { id: "output", label: "Output" },
  { id: "preview", label: "Preview" },
] as const;

const useStyles = makeStyles({
  body: {
    display: "flex",
    width: "100%",
    height: "min(72vh, 42rem)",
    minHeight: 0,
    overflow: "hidden",
  },
  rail: {
    flexShrink: 0,
    width: "148px",
    overflowY: "auto",
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalXS,
    borderRight: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  scroll: {
    flex: 1,
    minWidth: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
  },
  page: {
    width: "100%",
    maxWidth: "680px",
    boxSizing: "border-box",
    paddingInline: tokens.spacingHorizontalXL,
    paddingBottom: tokens.spacingVerticalXXL,
  },
});

function loadDraft(storage: PluginStorage | null): LammpsEqConfig {
  if (!storage) return defaultConfig();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return defaultConfig();
    return normalizeConfig(JSON.parse(raw)) ?? defaultConfig();
  } catch {
    return defaultConfig();
  }
}

function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Compact host-native settings surface: section rail and one scroll area. */
export function WizardDialog({
  storage,
}: {
  storage: PluginStorage | null;
}) {
  const styles = useStyles();
  const [config, setConfig] = useState<LammpsEqConfig>(() => loadDraft(storage));
  const [activeId, setActiveId] = useState<string>(CATEGORIES[0].id);
  const scrollRef = useRef<HTMLDivElement>(null);
  const navLockUntil = useRef(0);

  const script = useMemo(() => generateLammpsEqInput(config), [config]);

  const persist = useCallback(
    (next: LammpsEqConfig) => {
      setConfig(next);
      try {
        storage?.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore quota */
      }
    },
    [storage],
  );

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(script);
    } catch {
      globalThis.prompt?.("Copy script:", script);
    }
  };

  const scrollToCategory = useCallback((id: string) => {
    const root = scrollRef.current;
    if (!root) return;
    const target = root.querySelector<HTMLElement>(
      `[data-settings-section="${id}"]`,
    );
    if (!target) return;
    setActiveId(id);
    navLockUntil.current = performance.now() + 450;
    const top =
      target.getBoundingClientRect().top -
      root.getBoundingClientRect().top +
      root.scrollTop;
    root.scrollTo({ top: Math.max(0, top - 8), behavior: "smooth" });
  }, []);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const ids = CATEGORIES.map((c) => c.id);
    const nodes = ids
      .map((id) =>
        root.querySelector<HTMLElement>(`[data-settings-section="${id}"]`),
      )
      .filter((el): el is HTMLElement => el != null);
    if (nodes.length === 0) return;

    const updateActive = () => {
      if (performance.now() < navLockUntil.current) return;
      const rootTop = root.getBoundingClientRect().top;
      const threshold = rootTop + root.clientHeight * 0.28;
      let current = nodes[0].dataset.settingsSection ?? nodes[0].id;
      for (const node of nodes) {
        if (node.getBoundingClientRect().top <= threshold) {
          current = node.dataset.settingsSection ?? node.id;
        } else {
          break;
        }
      }
      setActiveId((prev) => (prev === current ? prev : current));
    };

    updateActive();
    root.addEventListener("scroll", updateActive, { passive: true });
    return () => root.removeEventListener("scroll", updateActive);
  }, []);

  const setInit = (init: typeof config.init) => persist({ ...config, init });

  // Scrim, Escape, focus trap and the title/close header belong to the host
  // dialog shell (`api.dialogs`). This component renders body content only.
  return (
    <div className={styles.body}>
      <TabList
        vertical
        size="small"
        className={styles.rail}
        aria-label="LAMMPS sections"
        selectedValue={activeId}
        onTabSelect={(_, data) => scrollToCategory(String(data.value))}
      >
        {CATEGORIES.map((cat) => (
          <Tab key={cat.id} value={cat.id}>
            {cat.label}
          </Tab>
        ))}
      </TabList>

      <div ref={scrollRef} className={styles.scroll}>
        <div className={styles.page}>
          <SystemSection value={config.init} onChange={setInit} />
          <ForceFieldSection
            value={config.init.forceField}
            onChange={(forceField) => setInit({ ...config.init, forceField })}
          />
          <NeighborSection value={config.init} onChange={setInit} />
          <ThermoSection value={config.init} onChange={setInit} />

          <SettingsSection
            id="minimize"
            title="Minimize"
            description="Optional energy minimization before equilibration stages."
          >
            <MinimizeStep
              value={config.minimize}
              onChange={(minimize) => persist({ ...config, minimize })}
            />
          </SettingsSection>

          <SettingsSection
            id="equilibration"
            title="Equilibration"
            description="Temperature schedule. Each control point ends a run segment."
          >
            <EquilibrationStep
              tempPoints={config.tempPoints}
              units={config.init.units}
              onChange={(tempPoints) => persist({ ...config, tempPoints })}
            />
          </SettingsSection>

          <SettingsSection
            id="output"
            title="Output"
            description="Dump, restart, and final write_data paths."
          >
            <OutputStep
              value={config.output}
              onChange={(output) => persist({ ...config, output })}
            />
          </SettingsSection>

          <SettingsSection
            id="preview"
            title="Preview"
            description="Generated classic LAMMPS input script."
            last
          >
            <PreviewStep
              script={script}
              onCopy={() => void onCopy()}
              onDownload={() => downloadText(DEFAULT_SCRIPT_FILENAME, script)}
            />
          </SettingsSection>
        </div>
      </div>
    </div>
  );
}
