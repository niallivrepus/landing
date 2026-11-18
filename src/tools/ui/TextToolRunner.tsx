/**
 * **Purpose:** Instant text tools on jokuh.com/tools: QR code, password, hash, Base64, word count, color and
 * timestamp converters. Everything runs in the browser; nothing is sent anywhere.
 * **SSR:** first render is deterministic (no random values, no clock, no DOM) so the prerender can bake it;
 * anything random or time-based fills in after mount.
 * **Connects to:** `engines/text.ts`, `engines/qr.ts`, `engines/hash.ts`, `engines/pdf-render.ts` (PDF text).
 */
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { fileExtension, formatBytes, type ToolPage } from "../registry";
import {
  base64ToBytes,
  bytesToBase64,
  colorFormats,
  decodeBase64Text,
  encodeBase64Text,
  generatePassword,
  parseColor,
  parseTimestamp,
  relativeTime,
  wordStats,
} from "../engines/text";
import type { HashAlgorithm } from "../engines/hash";

function useCopy(): [string | null, (key: string, value: string) => void] {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (key: string, value: string) => {
    const done = () => {
      setCopied(key);
      window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1600);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).then(done, () => undefined);
    } else {
      const area = document.createElement("textarea");
      area.value = value;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
      done();
    }
  };
  return [copied, copy];
}

function CopyButton({ id, value, copied, onCopy }: { id: string; value: string; copied: string | null; onCopy: (key: string, value: string) => void }) {
  return (
    <button type="button" className="jk-btn jk-btn--secondary jk-btn--sm" disabled={!value} onClick={() => onCopy(id, value)}>
      {copied === id ? "Copied" : "Copy"}
    </button>
  );
}

function Pills({ label, values, value, onChange, render }: { label: string; values: string[]; value: string; onChange: (v: string) => void; render?: (v: string) => string }) {
  return (
    <div className="tl-row">
      <span className="tl-label">{label}</span>
      <div className="tl-pills" role="radiogroup" aria-label={label}>
        {values.map((v) => (
          <button key={v} type="button" role="radio" className="tl-pill" aria-checked={v === value} onClick={() => onChange(v)}>
            {render ? render(v) : v}
          </button>
        ))}
      </div>
    </div>
  );
}

function OutRow({ label, value, copyId, copied, onCopy, testId }: { label: string; value: string; copyId: string; copied: string | null; onCopy: (key: string, value: string) => void; testId?: string }) {
  return (
    <div className="tl-out">
      <span className="tl-out__label">{label}</span>
      <span className="tl-out__value tl-mono" data-testid={testId}>
        {value || "—"}
      </span>
      <CopyButton id={copyId} value={value} copied={copied} onCopy={onCopy} />
    </div>
  );
}

function FilePick({ onFile, accept, label }: { onFile: (file: File) => void; accept?: string; label: string }) {
  const id = useId();
  return (
    <label className="tl-add" htmlFor={id}>
      <input
        id={id}
        className="tl-drop__input"
        type="file"
        accept={accept}
        data-testid="tool-file-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
      {label}
    </label>
  );
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ---------- QR ----------

function QrTool() {
  const id = useId();
  const [text, setText] = useState("");
  const [qr, setQr] = useState<typeof import("../engines/qr") | null>(null);
  useEffect(() => {
    void import("../engines/qr").then(setQr);
  }, []);
  type QrResult = { ok: true; matrix: import("../engines/qr").QrMatrix; svg: string } | { ok: false; error: string };
  const result = useMemo((): QrResult | null => {
    if (!qr || !text.trim()) return null;
    try {
      const matrix = qr.encodeQr(text);
      return { ok: true, matrix, svg: qr.qrToSvg(matrix) };
    } catch {
      return { ok: false, error: "That's too much text for one QR code. Keep it under about 2,000 characters." };
    }
  }, [qr, text]);
  return (
    <>
      <label className="tl-sr-only" htmlFor={id}>
        Text or link
      </label>
      <textarea
        id={id}
        className="tl-textarea"
        style={{ minHeight: 88 }}
        placeholder="https://example.com"
        value={text}
        onChange={(e) => setText(e.target.value)}
        data-testid="tool-text"
      />
      <div className="tl-qr">
        {result?.ok ? (
          <div className="tl-qr__img" data-testid="qr-preview" dangerouslySetInnerHTML={{ __html: result.svg }} role="img" aria-label="QR code preview" />
        ) : (
          <div className="tl-qr__img tl-qr__empty">{result && !result.ok ? result.error : "Your QR code appears here as you type."}</div>
        )}
        <div className="tl-actions" style={{ marginTop: 0 }}>
          <button
            type="button"
            className="jk-btn jk-btn--accent jk-btn--md"
            disabled={!result?.ok}
            onClick={async () => {
              if (!qr || !result?.ok) return;
              downloadBlob(await qr.qrToPng(result.matrix), "qr-code.png");
            }}
          >
            Download PNG
          </button>
          <button
            type="button"
            className="jk-btn jk-btn--secondary jk-btn--md"
            disabled={!result?.ok}
            onClick={() => result?.ok && downloadBlob(new Blob([result.svg], { type: "image/svg+xml" }), "qr-code.svg")}
          >
            Download SVG
          </button>
        </div>
      </div>
    </>
  );
}

// ---------- password ----------

function PasswordTool({ copied, onCopy }: { copied: string | null; onCopy: (k: string, v: string) => void }) {
  const [length, setLength] = useState("24");
  const [style, setStyle] = useState<"random" | "words">("random");
  const [password, setPassword] = useState<{ value: string; bits: number } | null>(null);
  const regenerate = () => setPassword(generatePassword(Number(length), style));
  useEffect(regenerate, [length, style]);
  return (
    <>
      <Pills label="Length" values={["16", "24", "32"]} value={length} onChange={setLength} />
      <Pills label="Style" values={["random", "words"]} value={style} onChange={(v) => setStyle(v as "random" | "words")} render={(v) => (v === "random" ? "Random" : "Words")} />
      <div className="tl-out" style={{ marginTop: 16 }}>
        <span className="tl-out__value tl-mono" data-testid="password-value" style={{ fontSize: 17 }}>
          {password?.value ?? "Generating…"}
        </span>
        <CopyButton id="pw" value={password?.value ?? ""} copied={copied} onCopy={onCopy} />
      </div>
      <div className="tl-actions">
        <button type="button" className="jk-btn jk-btn--primary jk-btn--md" onClick={regenerate}>
          Generate another
        </button>
        {password ? <span className="tl-where">About {password.bits} bits of randomness</span> : null}
      </div>
    </>
  );
}

// ---------- hash ----------

function HashTool({ initial, copied, onCopy }: { initial: HashAlgorithm; copied: string | null; onCopy: (k: string, v: string) => void }) {
  const id = useId();
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>(initial);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [hash, setHash] = useState("");
  const [expected, setExpected] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!file && !text) {
        setHash("");
        return;
      }
      setBusy(true);
      const { hashBytes } = await import("../engines/hash");
      const bytes = file ? new Uint8Array(await file.arrayBuffer()) : new TextEncoder().encode(text);
      const value = await hashBytes(bytes, algorithm);
      if (!cancelled) {
        setHash(value);
        setBusy(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [algorithm, text, file]);
  const match = expected.trim() ? expected.trim().toLowerCase() === hash : null;
  return (
    <>
      {file ? (
        <div className="tl-file">
          <span className="tl-file__name">{file.name}</span>
          <span className="tl-file__meta">{formatBytes(file.size)}</span>
          <button type="button" className="tl-icon-btn" aria-label="Remove file" onClick={() => setFile(null)}>
            ×
          </button>
        </div>
      ) : (
        <>
          <label className="tl-sr-only" htmlFor={id}>
            Text to hash
          </label>
          <textarea id={id} className="tl-textarea" style={{ minHeight: 96 }} placeholder="Type or paste text" value={text} onChange={(e) => setText(e.target.value)} data-testid="tool-text" />
          <FilePick onFile={setFile} label="Or hash a file instead" />
        </>
      )}
      <Pills label="Algorithm" values={["sha256", "sha1", "md5"]} value={algorithm} onChange={(v) => setAlgorithm(v as HashAlgorithm)} render={(v) => (v === "sha256" ? "SHA-256" : v === "sha1" ? "SHA-1" : "MD5")} />
      <OutRow label={busy ? "Hashing…" : algorithm === "sha256" ? "SHA-256" : algorithm === "sha1" ? "SHA-1" : "MD5"} value={hash} copyId="hash" copied={copied} onCopy={onCopy} testId="hash-value" />
      <div className="tl-row">
        <label className="tl-label" htmlFor={`${id}-cmp`}>
          Compare
        </label>
        <input id={`${id}-cmp`} className="tl-input tl-mono" style={{ flex: "1 1 240px" }} placeholder="Paste the expected hash" value={expected} onChange={(e) => setExpected(e.target.value)} />
      </div>
      {match !== null ? <p className={match ? "tl-note" : "tl-error"}>{match ? "✓ Match. The file is exactly what was expected." : "No match. The data differs from the expected hash."}</p> : null}
    </>
  );
}

// ---------- base64 ----------

function Base64Tool({ copied, onCopy }: { copied: string | null; onCopy: (k: string, v: string) => void }) {
  const id = useId();
  const [direction, setDirection] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState("");
  const [fileResult, setFileResult] = useState<{ name: string; b64: string } | null>(null);
  const output = useMemo(() => {
    if (fileResult) return { text: fileResult.b64, bytes: null as Uint8Array | null, error: null as string | null };
    if (!input) return { text: "", bytes: null, error: null };
    try {
      if (direction === "encode") return { text: encodeBase64Text(input), bytes: null, error: null };
      const decoded = decodeBase64Text(input);
      return { text: decoded.text ?? "", bytes: decoded.text === null ? decoded.bytes : null, error: null };
    } catch {
      return { text: "", bytes: null, error: "That isn't valid Base64." };
    }
  }, [direction, input, fileResult]);
  return (
    <>
      <Pills label="Direction" values={["encode", "decode"]} value={direction} onChange={(v) => { setDirection(v as "encode" | "decode"); setFileResult(null); }} render={(v) => (v === "encode" ? "Encode" : "Decode")} />
      <div style={{ marginTop: 14 }}>
        <label className="tl-sr-only" htmlFor={id}>
          Input
        </label>
        {fileResult ? (
          <div className="tl-file">
            <span className="tl-file__name">{fileResult.name}</span>
            <button type="button" className="tl-icon-btn" aria-label="Remove file" onClick={() => setFileResult(null)}>
              ×
            </button>
          </div>
        ) : (
          <textarea id={id} className="tl-textarea" style={{ minHeight: 96 }} placeholder={direction === "encode" ? "Type or paste text" : "Paste Base64"} value={input} onChange={(e) => setInput(e.target.value)} data-testid="tool-text" />
        )}
        {direction === "encode" && !fileResult ? (
          <FilePick label="Or encode a file" onFile={async (file) => setFileResult({ name: file.name, b64: bytesToBase64(new Uint8Array(await file.arrayBuffer())) })} />
        ) : null}
      </div>
      {output.error ? <p className="tl-error">{output.error}</p> : null}
      {output.bytes ? (
        <div className="tl-actions">
          <span className="tl-where">That decodes to binary data ({formatBytes(output.bytes.length)}).</span>
          <button type="button" className="jk-btn jk-btn--accent jk-btn--md" onClick={() => downloadBlob(new Blob([output.bytes as BlobPart]), "decoded.bin")}>
            Download file
          </button>
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          <textarea className="tl-textarea tl-mono" readOnly value={output.text} placeholder="Result" aria-label="Result" data-testid="base64-output" style={{ minHeight: 96 }} />
          <div className="tl-actions" style={{ marginTop: 10 }}>
            <CopyButton id="b64" value={output.text} copied={copied} onCopy={onCopy} />
            {direction === "decode" && output.text ? (
              <button type="button" className="tl-link-btn" onClick={() => downloadBlob(new Blob([base64ToBytes(input) as BlobPart]), "decoded.txt")}>
                Download as file
              </button>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}

// ---------- word count ----------

function WordCountTool() {
  const id = useId();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const stats = useMemo(() => wordStats(text), [text]);
  const loadFile = async (file: File) => {
    const ext = fileExtension(file.name);
    setStatus(`Reading ${file.name}…`);
    try {
      if (ext === "pdf") {
        const { pdfText } = await import("../engines/pdf-render");
        setText(await pdfText(file));
      } else if (ext === "docx") {
        const { unzipSync, strFromU8 } = await import("fflate");
        const files = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => f.name === "word/document.xml" });
        const xml = files["word/document.xml"] ? strFromU8(files["word/document.xml"]) : "";
        const doc = new DOMParser().parseFromString(xml, "application/xml");
        const paragraphs = Array.from(doc.getElementsByTagNameNS("*", "p")).map((p) =>
          Array.from(p.getElementsByTagNameNS("*", "t")).map((t) => t.textContent ?? "").join(""),
        );
        setText(paragraphs.join("\n\n"));
      } else {
        setText(await file.text());
      }
      setStatus(null);
    } catch {
      setStatus("Couldn't read that file. Try copying the text in instead.");
    }
  };
  const minutes = stats.readingMinutes;
  const items: [string, string][] = [
    ["Words", stats.words.toLocaleString("en-US")],
    ["Characters", stats.characters.toLocaleString("en-US")],
    ["Without spaces", stats.charactersNoSpaces.toLocaleString("en-US")],
    ["Sentences", stats.sentences.toLocaleString("en-US")],
    ["Paragraphs", stats.paragraphs.toLocaleString("en-US")],
    ["Reading time", stats.words === 0 ? "0 min" : minutes < 1 ? "< 1 min" : `${Math.round(minutes)} min`],
  ];
  return (
    <>
      <label className="tl-sr-only" htmlFor={id}>
        Text
      </label>
      <textarea id={id} className="tl-textarea" style={{ minHeight: 160 }} placeholder="Type or paste your text" value={text} onChange={(e) => setText(e.target.value)} data-testid="tool-text" />
      <FilePick label="Or open a .txt, .docx or .pdf file" accept=".txt,.md,.docx,.pdf,text/plain" onFile={loadFile} />
      {status ? <p className="tl-note">{status}</p> : null}
      <div className="tl-stats" data-testid="word-stats">
        {items.map(([label, value]) => (
          <div className="tl-stat" key={label}>
            <span className="tl-stat__value">{value}</span>
            <span className="tl-stat__label">{label}</span>
          </div>
        ))}
      </div>
    </>
  );
}

// ---------- color ----------

function ColorTool({ copied, onCopy }: { copied: string | null; onCopy: (k: string, v: string) => void }) {
  const id = useId();
  const [input, setInput] = useState("#0066ff");
  const color = parseColor(input);
  return (
    <>
      <div className="tl-row" style={{ marginTop: 0 }}>
        <label className="tl-label" htmlFor={id}>
          Color
        </label>
        <input id={id} className="tl-input tl-mono" style={{ flex: "1 1 220px", maxWidth: 360 }} value={input} onChange={(e) => setInput(e.target.value)} data-testid="tool-text" spellCheck={false} />
        <span className="tl-swatch" style={{ background: color ? `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})` : "transparent" }} aria-hidden />
      </div>
      {color ? (
        <div style={{ marginTop: 8 }}>
          {colorFormats(color).map((f) => (
            <OutRow key={f.label} label={f.label} value={f.value} copyId={f.label} copied={copied} onCopy={onCopy} testId={`color-${f.label.toLowerCase().replace(/[^a-z]/g, "")}`} />
          ))}
        </div>
      ) : (
        <p className="tl-error">Enter a color like #0066ff, rgb(0, 102, 255) or hsl(216, 100%, 50%).</p>
      )}
    </>
  );
}

// ---------- timestamp ----------

function TimestampTool({ copied, onCopy }: { copied: string | null; onCopy: (k: string, v: string) => void }) {
  const id = useId();
  const [input, setInput] = useState("");
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const seconds = Math.floor(Date.now() / 1000);
    setInput((current) => current || String(seconds));
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const date = input ? parseTimestamp(input) : null;
  const rows: [string, string][] = date
    ? [
        ["UTC", date.toUTCString()],
        ["Your time", date.toLocaleString(undefined, { dateStyle: "full", timeStyle: "long" })],
        ["ISO 8601", date.toISOString()],
        ["Seconds", String(Math.floor(date.getTime() / 1000))],
        ["Milliseconds", String(date.getTime())],
        ["Relative", now ? relativeTime(date, now) : ""],
      ]
    : [];
  return (
    <>
      <div className="tl-row" style={{ marginTop: 0 }}>
        <label className="tl-label" htmlFor={id}>
          Timestamp or date
        </label>
        <input id={id} className="tl-input tl-mono" style={{ flex: "1 1 240px", maxWidth: 380 }} value={input} placeholder="1760486400 or 2026-10-15 09:30" onChange={(e) => setInput(e.target.value)} data-testid="tool-text" spellCheck={false} />
        <button type="button" className="jk-btn jk-btn--secondary jk-btn--sm" onClick={() => setInput(String(Math.floor(Date.now() / 1000)))}>
          Now
        </button>
      </div>
      {input && !date ? <p className="tl-error">Enter a Unix timestamp (seconds or milliseconds) or a date like 2026-10-15 09:30.</p> : null}
      <div style={{ marginTop: 8 }}>
        {rows.map(([label, value]) => (
          <OutRow key={label} label={label} value={value} copyId={label} copied={copied} onCopy={onCopy} />
        ))}
      </div>
    </>
  );
}

export function TextToolRunner({ page }: { page: ToolPage }) {
  const [copied, copy] = useCopy();
  let body: ReactNode;
  switch (page.tool.id) {
    case "qr-code":
      body = <QrTool />;
      break;
    case "password":
      body = <PasswordTool copied={copied} onCopy={copy} />;
      break;
    case "hash":
      body = <HashTool initial={page.slug === "md5-hash" ? "md5" : "sha256"} copied={copied} onCopy={copy} />;
      break;
    case "base64":
      body = <Base64Tool copied={copied} onCopy={copy} />;
      break;
    case "word-count":
      body = <WordCountTool />;
      break;
    case "color-convert":
      body = <ColorTool copied={copied} onCopy={copy} />;
      break;
    case "timestamp-convert":
      body = <TimestampTool copied={copied} onCopy={copy} />;
      break;
    default:
      body = null;
  }
  return (
    <div className="tl-card" data-testid="tool-card">
      {body}
    </div>
  );
}
