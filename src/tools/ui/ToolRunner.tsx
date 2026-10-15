/**
 * **Purpose:** The working file tool on every jokuh.com/tools page: drop zone → output format + options → one
 * primary button → honest progress → result rows with Download. Runs in the browser when the registry's
 * `run.web.device` covers the output and input; otherwise uses the public `tool-jobs` server API.
 * **SSR:** renders the idle state with no browser APIs, so `scripts/prerender-tools.tsx` can bake it into HTML.
 * **Connects to:** `device-jobs.ts`, `server-jobs.ts`, `registry.ts`, `content.ts` (button labels), `tools.css`.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type DragEvent } from "react";
import { primaryActionLabel } from "../content";
import { toolErrorMessage } from "../engines/errors";
import type { Progress, ToolResult } from "../device-jobs";
import {
  TOOL_LIMITS,
  acceptedExtensions,
  fileExtension,
  formatBytes,
  formatLabel,
  mimeForExtension,
  pageRunMode,
  webRunMode,
  type ToolDef,
  type ToolPage,
  type WebRunMode,
} from "../registry";

type Phase =
  | { kind: "pick" }
  | { kind: "running"; progress: Progress; mode: WebRunMode }
  | { kind: "done"; result: ToolResult; mode: WebRunMode }
  | { kind: "error"; message: string; retry: boolean };

const HIDDEN_OUTPUTS = new Set(["same", "files", "file"]);

function outputChoices(tool: ToolDef): string[] {
  return tool.outputs.filter((o) => !HIDDEN_OUTPUTS.has(o));
}

/** Where the job runs for these files, or the sentence explaining why it can't. */
function planRun(tool: ToolDef, output: string, files: File[]): { mode: WebRunMode } | { problem: string } {
  const accepted = acceptedExtensions(tool);
  let mode: WebRunMode = "device";
  for (const file of files) {
    const ext = fileExtension(file.name);
    if (accepted && !accepted.includes(ext)) {
      return { problem: `"${file.name}" isn't a supported file here. This tool takes ${describeAccepted(tool)}.` };
    }
    const fileMode = webRunMode(tool, output, ext);
    if (!fileMode) return { problem: `${formatLabel(output)} isn't available for ${ext ? ext.toUpperCase() : "that file"} here.` };
    if (fileMode === "server") mode = "server";
  }
  const maxMb = mode === "server" ? TOOL_LIMITS.anon_server_mb : TOOL_LIMITS.device_max_mb;
  const big = files.find((f) => f.size > maxMb * 1024 * 1024);
  if (big) {
    return {
      problem:
        mode === "server"
          ? `"${big.name}" is over ${maxMb} MB, the limit here. The Jokuh app takes files up to ${Math.round(TOOL_LIMITS.user_server_mb / 1024)} GB.`
          : `"${big.name}" is too large to process in a browser (over ${Math.round(maxMb / 1024)} GB).`,
    };
  }
  return { mode };
}

function describeAccepted(tool: ToolDef): string {
  const exts = acceptedExtensions(tool);
  if (!exts) return "any file";
  const unique = [...new Set(exts.map((e) => formatLabel(fileExtension(`x.${e}`))))];
  if (unique.length <= 1) return unique.join("");
  return `${unique.slice(0, -1).join(", ")} and ${unique[unique.length - 1]}`;
}

/** Drop-zone hint led by the page's own format: "HEIC, JPG, PNG and more". */
function dropHint(page: ToolPage): string {
  const exts = acceptedExtensions(page.tool);
  if (!exts) return "Any file";
  const labels = [...new Set(exts.map((e) => formatLabel(fileExtension(`x.${e}`))))];
  const from = formatLabel(fileExtension(`x.${page.from}`));
  if (!labels.includes(from)) return describeAccepted(page.tool);
  const others = labels.filter((l) => l !== from);
  if (!others.length) return from;
  return others.length > 2 ? `${from}, ${others.slice(0, 2).join(", ")} and more` : `${from}, ${others.join(" and ")}`;
}

function acceptAttr(tool: ToolDef): string | undefined {
  const exts = acceptedExtensions(tool);
  if (!exts) return undefined;
  const parts = new Set<string>();
  for (const ext of exts) {
    parts.add(`.${ext}`);
    const mime = mimeForExtension(fileExtension(`x.${ext}`));
    if (mime !== "application/octet-stream") parts.add(mime);
  }
  return [...parts].join(",");
}

function percent(fraction: number | undefined): string {
  return fraction === undefined ? "" : `${Math.round(fraction * 100)} %`;
}

function WhereLabel({ mode }: { mode: WebRunMode }) {
  return (
    <span className="tl-where" data-testid="tool-where">
      <span className="tl-where__dot" data-mode={mode} aria-hidden />
      {mode === "device" ? "On this device" : "Jokuh server · deleted within 1 hour"}
    </span>
  );
}

function ResultRows({ result, single }: { result: ToolResult; single: boolean }) {
  const urls = useMemo(() => result.files.map((f) => URL.createObjectURL(f.blob)), [result]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const shown = result.files.slice(0, 200);
  return (
    <div>
      {shown.map((file, i) => {
        const isImage = /^image\/(jpeg|png|webp|gif)$/.test(file.blob.type) || /\.(jpe?g|png|webp|gif)$/i.test(file.name);
        const isZipOfMany = i === 0 && file.name.endsWith(".zip") && result.files.length > 1;
        return (
          <div className="tl-result" key={`${file.name}-${i}`} data-testid="tool-result">
            {isImage && result.files.length <= 12 ? <img className="tl-result__thumb" src={urls[i]} alt="" /> : null}
            <div className="tl-result__body">
              <span className="tl-result__name">{isZipOfMany ? `All ${result.files.length - 1} files (ZIP)` : file.name}</span>
              <span className="tl-result__meta">
                {single && i === 0 && result.inputBytes ? `${formatBytes(result.inputBytes)} → ${formatBytes(file.blob.size)}` : formatBytes(file.blob.size)}
                {file.note ? ` · ${file.note}` : ""}
              </span>
            </div>
            <a
              className={`jk-btn ${i === 0 ? "jk-btn--accent" : "jk-btn--secondary"} jk-btn--md`}
              href={urls[i]}
              download={file.name}
              data-testid="tool-download"
            >
              Download
            </a>
          </div>
        );
      })}
      {result.files.length > shown.length ? (
        <p className="tl-note">Showing the first {shown.length} files. Download the ZIP to get everything.</p>
      ) : null}
    </div>
  );
}

export function ToolRunner({ page }: { page: ToolPage }) {
  const tool = page.tool;
  const inputId = useId();
  const choices = outputChoices(tool);
  const initialOutput = choices.includes(page.to) ? page.to : (choices.includes(tool.default_output) ? tool.default_output : (choices[0] ?? tool.default_output));
  const [files, setFiles] = useState<File[]>([]);
  const [output, setOutput] = useState(initialOutput);
  const [options, setOptions] = useState<Record<string, string>>(() =>
    Object.fromEntries(tool.options.map((o) => [o.id, o.default])),
  );
  const [phase, setPhase] = useState<Phase>({ kind: "pick" });
  const [dragOver, setDragOver] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const plan = files.length ? planRun(tool, output, files) : null;

  // Warm the engine for the chosen job as soon as files are in.
  useEffect(() => {
    if (plan && "mode" in plan && plan.mode === "device") {
      void import("../device-jobs").then((m) => m.preloadDeviceEngine(tool, output));
    }
  }, [plan && "mode" in plan ? plan.mode : null, tool, output]);

  const addFiles = useCallback(
    (list: FileList | File[] | null) => {
      if (!list) return;
      const incoming = Array.from(list);
      if (!incoming.length) return;
      setPhase({ kind: "pick" });
      setFiles((current) => (tool.multi ? [...current, ...incoming] : incoming.slice(0, 1)));
    },
    [tool.multi],
  );

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    addFiles(event.dataTransfer.files);
  };

  const run = async () => {
    if (!plan || !("mode" in plan)) return;
    const minFiles = tool.min_files ?? 1;
    if (files.length < minFiles) {
      setPhase({ kind: "error", message: `Add at least ${minFiles} files.`, retry: false });
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const mode = plan.mode;
    setPhase({ kind: "running", mode, progress: { stage: "Starting" } });
    const onProgress = (progress: Progress) => {
      if (!controller.signal.aborted) setPhase({ kind: "running", mode, progress });
    };
    try {
      const result =
        mode === "device"
          ? await (await import("../device-jobs")).runDeviceJob(tool, output, files, options, onProgress)
          : await (await import("../server-jobs")).runServerJob(tool.id, output, files, options, onProgress, controller.signal);
      if (!controller.signal.aborted) setPhase({ kind: "done", result, mode });
    } catch (error) {
      if (controller.signal.aborted) return;
      setPhase({ kind: "error", message: toolErrorMessage(error), retry: true });
    }
  };

  const reset = () => {
    abortRef.current?.abort();
    setFiles([]);
    setPhase({ kind: "pick" });
    if (inputRef.current) inputRef.current.value = "";
  };

  const move = (index: number, delta: number) => {
    setFiles((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item!);
      return next;
    });
  };

  const accept = acceptAttr(tool);
  const limitHint = pageRunMode(page) === "server" ? `Up to ${TOOL_LIMITS.anon_server_mb} MB per file` : "Stays on your device";
  const fileInput = (
    <input
      ref={inputRef}
      id={inputId}
      className="tl-drop__input"
      type="file"
      multiple={tool.multi}
      accept={accept}
      data-testid="tool-file-input"
      onChange={(event) => {
        addFiles(event.target.files);
        // Let the same file be picked again after removing it.
        event.target.value = "";
      }}
    />
  );

  if (phase.kind === "running") {
    const { progress } = phase;
    return (
      <div className="tl-card" aria-live="polite" data-testid="tool-card">
        <div className="tl-progress" data-testid="tool-progress">
          <div className="tl-progress__text">
            <span>
              {progress.stage}
              {progress.fraction !== undefined ? ` · ${percent(progress.fraction)}` : "…"}
            </span>
          </div>
          <div className="tl-progress__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.fraction !== undefined ? Math.round(progress.fraction * 100) : undefined}>
            <div
              className="tl-progress__fill"
              data-indeterminate={progress.fraction === undefined ? "true" : "false"}
              style={progress.fraction !== undefined ? { width: `${Math.max(2, progress.fraction * 100)}%` } : undefined}
            />
          </div>
        </div>
        <div className="tl-actions">
          <WhereLabel mode={phase.mode} />
          <button type="button" className="tl-link-btn" onClick={reset}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if (phase.kind === "done") {
    return (
      <div className="tl-card" aria-live="polite" data-testid="tool-card">
        <p className="tl-done-title" data-testid="tool-done">
          <span aria-hidden>✓</span> Done
        </p>
        <ResultRows result={phase.result} single={files.length === 1} />
        {phase.result.note ? <p className="tl-note">{phase.result.note}</p> : null}
        <div className="tl-actions">
          <WhereLabel mode={phase.mode} />
          <button type="button" className="tl-link-btn" onClick={reset}>
            {tool.multi ? "Start over" : "Convert another file"}
          </button>
        </div>
      </div>
    );
  }

  const problem = plan && "problem" in plan ? plan.problem : null;
  const mode = plan && "mode" in plan ? plan.mode : null;

  return (
    <div
      className="tl-card"
      data-testid="tool-card"
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      {files.length === 0 ? (
        <label className="tl-drop" htmlFor={inputId} data-over={dragOver ? "true" : "false"}>
          {fileInput}
          <span className="tl-drop__title">
            {tool.multi ? `Drop ${page.from === "files" ? "" : `${formatLabel(page.from)} `}files here` : `Drop ${articleOrNot(page)} here`}
          </span>
          <span className="jk-btn jk-btn--primary jk-btn--md">Choose {tool.multi ? "files" : "a file"}</span>
          <span className="tl-drop__hint">
            {dropHint(page)} · {limitHint}
          </span>
        </label>
      ) : (
        <>
          <div className="tl-files" data-testid="tool-files">
            {files.map((file, index) => (
              <div className="tl-file" key={`${file.name}-${index}-${file.size}`}>
                <span className="tl-file__name">{file.name}</span>
                <span className="tl-file__meta">{formatBytes(file.size)}</span>
                {tool.id === "merge-pdf" && files.length > 1 ? (
                  <>
                    <button type="button" className="tl-icon-btn" aria-label={`Move ${file.name} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                      ↑
                    </button>
                    <button type="button" className="tl-icon-btn" aria-label={`Move ${file.name} down`} disabled={index === files.length - 1} onClick={() => move(index, 1)}>
                      ↓
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  className="tl-icon-btn"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                >
                  ×
                </button>
              </div>
            ))}
            {tool.multi ? (
              <label className="tl-add" htmlFor={inputId}>
                {fileInput}+ Add more
              </label>
            ) : (
              <label className="tl-add" htmlFor={inputId}>
                {fileInput}Choose a different file
              </label>
            )}
          </div>

          {choices.length > 1 ? (
            <div className="tl-row" role="radiogroup" aria-label="Output format">
              <span className="tl-label">Format</span>
              <div className="tl-pills">
                {choices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    role="radio"
                    className="tl-pill"
                    aria-checked={choice === output}
                    onClick={() => setOutput(choice)}
                  >
                    {formatLabel(choice)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {tool.options.map((option) => (
            <div className="tl-row" key={option.id}>
              <label className="tl-label" htmlFor={`${inputId}-${option.id}`}>
                {optionLabel(option.id)}
              </label>
              {option.type === "choice" ? (
                <div className="tl-pills" role="radiogroup" aria-label={optionLabel(option.id)}>
                  {(option.values ?? []).map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      className="tl-pill"
                      aria-checked={options[option.id] === value}
                      onClick={() => setOptions((current) => ({ ...current, [option.id]: value }))}
                    >
                      {optionValueLabel(option.id, value)}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  id={`${inputId}-${option.id}`}
                  className={`tl-input ${option.type === "time" ? "tl-input--short" : ""}`}
                  value={options[option.id] ?? ""}
                  placeholder={option.type === "time" ? (option.id === "end" ? "end of file" : "0:00") : "All pages, one file each (or 1-3, 5)"}
                  inputMode={option.type === "time" ? "numeric" : "text"}
                  onChange={(event) => setOptions((current) => ({ ...current, [option.id]: event.target.value }))}
                  style={option.type === "pages" ? { maxWidth: 360 } : undefined}
                />
              )}
            </div>
          ))}

          {problem ? <p className="tl-error" role="alert">{problem}</p> : null}

          <div className="tl-actions">
            <button type="button" className="jk-btn jk-btn--primary jk-btn--lg" disabled={!mode} onClick={run} data-testid="tool-run">
              {primaryActionLabel(tool, output)}
            </button>
            {mode ? <WhereLabel mode={mode} /> : null}
          </div>
        </>
      )}

      {phase.kind === "error" ? (
        <div className="tl-error" role="alert" data-testid="tool-error">
          {phase.message}{" "}
          {files.length && phase.retry ? (
            <button type="button" className="tl-link-btn" onClick={run}>
              Try again
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function articleOrNot(page: ToolPage): string {
  const label = formatLabel(page.from);
  if (page.from === "video" || page.from === "image" || page.from === "file") return `a ${label}`;
  if (page.from === "files") return "files";
  return `${/^[AEIOU]|^(MP|M4|MKV|SVG|HEX|RGB|MD5|SHA)/.test(label) && label !== "MOV" ? "an" : "a"} ${label} file`;
}

function optionLabel(id: string): string {
  const labels: Record<string, string> = {
    bitrate: "Bitrate",
    quality: "Size",
    width: "Width",
    max_side: "Longest side",
    start: "Start",
    end: "End",
    pages: "Pages",
  };
  return labels[id] ?? id;
}

function optionValueLabel(id: string, value: string): string {
  if (id === "bitrate") return value.replace("k", " kbps");
  if (id === "width" || id === "max_side") return `${value} px`;
  if (id === "quality") return value === "small" ? "Small" : value === "balanced" ? "Balanced" : "High quality";
  return value;
}
