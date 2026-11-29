import {
  APPEARANCE_PRESETS,
  APPEARANCE_STORAGE_KEYS,
  DEFAULT_APPEARANCE_PRESET_ID,
  DEFAULT_TEXT_SIZE_ID,
  LEGACY_FONT_TO_PRESET,
  LEGACY_SIZE_TO_ID,
  TEXT_SIZES,
} from "@/lib/appearance";

const THEME_COLORS: Record<string, string> = {
  light: "#ffffff",
  dark: "#0a0a0a",
  blue: "#153f50",
  sepia: "#f1ead7",
  "soft-dark": "#222529",
};

export function AppearanceScript() {
  const presets = Object.fromEntries(
    APPEARANCE_PRESETS.map((preset) => [
      preset.id,
      {
        body: preset.bodyCssVar,
        heading: preset.headingCssVar,
      },
    ])
  );
  const textSizes = Object.fromEntries(
    TEXT_SIZES.map((size) => [size.id, size.scale])
  );

  const script = [
    "(function(){try{",
    "var r=document.documentElement,o=Object.prototype.hasOwnProperty;",
    `var p=${JSON.stringify(presets)},s=${JSON.stringify(textSizes)},k=${JSON.stringify(APPEARANCE_STORAGE_KEYS)};`,
    `var lf=${JSON.stringify(LEGACY_FONT_TO_PRESET)},ls=${JSON.stringify(LEGACY_SIZE_TO_ID)},tc=${JSON.stringify(THEME_COLORS)};`,
    `var dp=${JSON.stringify(DEFAULT_APPEARANCE_PRESET_ID)},ds=${JSON.stringify(DEFAULT_TEXT_SIZE_ID)};`,
    "var pid=localStorage.getItem(k.preset);",
    "if(!pid||!o.call(p,pid)){var of=localStorage.getItem(k.legacyFont);if(of&&o.call(lf,of)){pid=lf[of];localStorage.setItem(k.preset,pid);}else{pid=dp;}}",
    "var sid=localStorage.getItem(k.textSize);",
    "if(!sid||!o.call(s,sid)){var os=localStorage.getItem(k.legacyTextSize);if(os&&o.call(ls,os)){sid=ls[os];localStorage.setItem(k.textSize,sid);}else{sid=ds;}}",
    "r.dataset.appearance=pid;r.dataset.textSize=sid;",
    'if(pid!==dp){var pr=p[pid];r.style.setProperty("--font-body","var("+pr.body+")");r.style.setProperty("--font-heading","var("+pr.heading+")");}',
    'if(sid!==ds){r.style.setProperty("--text-scale",String(s[sid]));}',
    'r.dataset.parrotEnabled=String(localStorage.getItem(k.parrotEnabled)!=="false");',
    'var th=localStorage.getItem("theme")||"dark";',
    'var at=th==="system"?(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):th;',
    'var nc=o.call(tc,at)?tc[at]:tc.light;',
    'var m=document.querySelector(\'meta[name="theme-color"]\');',
    'if(m&&m.getAttribute("content")!==nc){m.setAttribute("content",nc);}',
    "}catch(e){}})();",
  ].join("");

  return (
    <script
      id="appearance-script"
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
