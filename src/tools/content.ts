/**
 * **Purpose:** All words on jokuh.com/tools pages: H1 matching the search ("MP4 to MP3 converter"), meta title and
 * description, intro, the 3-step how-to, a short FAQ with real answers (limits from the registry, the plan's privacy
 * line, honest quality notes), related tools, and the prompt-bar CTA line.
 * **Connects to:** `registry.ts` (tools + limits), `ToolPageBody.tsx` (renders it), `seo.ts` (FAQPage JSON-LD),
 * `scripts/prerender-tools.tsx` (same copy baked into the crawler HTML).
 * Pure data: no DOM, no React.
 */
import {
  PRIVACY_LINE,
  TOOL_LIMITS,
  TOOL_PAGES,
  formatLabel,
  pageRunMode,
  type ToolDef,
  type ToolPage,
  type WebRunMode,
} from "./registry";

export type FaqItem = { q: string; a: string };
export type HowToStep = { name: string; text: string };

export type ToolPageCopy = {
  h1: string;
  metaTitle: string;
  description: string;
  intro: string;
  runLine: string;
  howToTitle: string;
  steps: HowToStep[];
  faq: FaqItem[];
  /** What to type in the Jokuh prompt bar for this job. */
  promptExample: string;
};

/** Search-intent H1 for pages that aren't "X to Y". */
const H1_OVERRIDES: Record<string, string> = {
  "remove-background": "Remove image background",
  "ocr-pdf": "OCR PDF: make a scanned PDF searchable",
  "sha256-checksum": "SHA-256 checksum calculator",
  "md5-hash": "MD5 hash generator",
  "base64-encode-decode": "Base64 encode and decode",
  "unix-timestamp-converter": "Unix timestamp converter",
  "word-counter": "Word counter",
  "qr-code-generator": "QR code generator",
  "password-generator": "Password generator",
};

/** "X to Y" titles become "X to Y converter"; everything else keeps its registry title. */
export function pageH1(page: ToolPage): string {
  if (H1_OVERRIDES[page.slug]) return H1_OVERRIDES[page.slug]!;
  if (/^\S+ to \S+$/i.test(page.title) || /^(Word|PowerPoint|Excel|Image|Video|PDF) to /i.test(page.title)) {
    return `${page.title} converter`;
  }
  return page.title;
}

/** Display label for a page's input (`mp4` → `MP4`, `video` → `video`, `image` → `image`). */
function fromLabel(page: ToolPage): string {
  return formatLabel(page.from);
}

function toLabel(page: ToolPage): string {
  return formatLabel(page.to);
}

/** One-line job description used in meta descriptions and the intro. */
function jobPhrase(page: ToolPage): string {
  const from = fromLabel(page);
  const to = toLabel(page);
  switch (page.tool.id) {
    case "video-to-audio":
      return page.from === "video" ? `Turn any video into an ${to} file` : `Extract the audio from ${articleFor(from)} ${from} as ${to}`;
    case "audio-convert":
      return `Convert ${from} audio to ${to}`;
    case "video-convert":
      return `Convert ${from} video to ${to}`;
    case "compress-video":
      return "Make a video smaller so it's easy to send or upload";
    case "trim-media":
      return "Cut a video down to the part you need";
    case "video-to-gif":
      return `Turn ${page.from === "video" ? "a video clip" : `${articleFor(from)} ${from} clip`} into an animated GIF`;
    case "image-convert":
      return `Convert ${from} images to ${to}`;
    case "compress-image":
      return page.from === "image" ? "Make JPG, PNG and WebP images smaller" : `Make ${from} images smaller`;
    case "resize-image":
      return "Resize photos to a maximum width or height";
    case "remove-background":
      return "Cut out the subject of a photo and get a transparent PNG";
    case "images-to-pdf":
      return `Turn one or more ${from} images into a PDF`;
    case "merge-pdf":
      return "Combine several PDF files into one";
    case "split-pdf":
      return "Pull pages out of a PDF, or split it into one file per page";
    case "pdf-to-images":
      return `Save every page of a PDF as ${articleFor(to)} ${to} image`;
    case "compress-pdf":
      return "Make a PDF smaller while keeping text sharp";
    case "pdf-ocr":
      return page.to === "txt"
        ? "Copy the text out of a photo, screenshot or scan"
        : "Add a searchable, selectable text layer to a scanned PDF";
    case "office-to-pdf":
      return `Convert ${from === "Excel" ? "an Excel spreadsheet" : `a ${from} document`} to PDF`;
    case "data-convert":
      return `Convert ${from === "Excel" ? "an Excel sheet" : from} to ${to === "Excel" ? "an Excel spreadsheet" : to}`;
    case "zip-files":
      return "Pack files into one ZIP archive";
    case "unzip":
      return "Open a ZIP archive and save the files inside";
    case "qr-code":
      return "Make a QR code for a link, Wi-Fi name or any text";
    case "password":
      return "Generate a strong random password";
    case "hash":
      return page.slug === "md5-hash" ? "Get the MD5 hash of text or a file" : "Get the SHA-256 checksum of a file or text";
    case "base64":
      return "Encode text or a file to Base64, or decode Base64 back";
    case "word-count":
      return "Count words, characters, sentences and reading time";
    case "color-convert":
      return "Convert HEX colors to RGB and HSL, and back";
    case "timestamp-convert":
      return "Convert Unix timestamps to dates, and dates to timestamps";
    default:
      return page.title;
  }
}

function articleFor(word: string): string {
  const spelledWithVowelSound = new Set(["MP4", "MP3", "M4A", "M4V", "MKV", "AVI", "SVG", "HEX", "RGB", "MD5", "SHA"]);
  return spelledWithVowelSound.has(word) || /^[aeiou]/i.test(word) ? "an" : "a";
}

function runLine(mode: WebRunMode, multi: boolean): string {
  if (mode === "device") return `Runs in your browser. Your ${multi ? "files never leave" : "file never leaves"} this device.`;
  return "Runs on the Jokuh server. Files are deleted within one hour, never logged.";
}

function stepsFor(page: ToolPage, mode: WebRunMode, h1: string): { title: string; steps: HowToStep[] } {
  const tool = page.tool;
  const to = toLabel(page);
  const from = fromLabel(page);
  if (tool.kind === "text") {
    const textSteps: Record<string, HowToStep[]> = {
      "qr-code": [
        { name: "Type or paste", text: "Enter the link or text you want the QR code to open." },
        { name: "Check the preview", text: "The code updates as you type. Scan it with your phone camera to test." },
        { name: "Download", text: "Save it as PNG for documents and chats, or SVG for print at any size." },
      ],
      password: [
        { name: "Pick a length", text: "24 characters is a good default; use 32 for keys you never type." },
        { name: "Choose a style", text: "Random characters are strongest; words are easier to type on a phone." },
        { name: "Copy it", text: "Copy the password into your password manager. Generate again for a new one." },
      ],
      hash: [
        { name: "Add text or a file", text: "Type text, or drop a file to hash its exact bytes." },
        { name: "Pick the algorithm", text: "SHA-256 for checksums and downloads, SHA-1 or MD5 for older systems." },
        { name: "Copy or compare", text: "Copy the hash, or paste the expected one to check that they match." },
      ],
      base64: [
        { name: "Choose a direction", text: "Encode turns text or a file into Base64; decode turns Base64 back." },
        { name: "Paste or drop", text: "Paste text, or drop a file to encode its bytes." },
        { name: "Copy or download", text: "Copy the result, or download it as a file." },
      ],
      "word-count": [
        { name: "Paste your text", text: "Or drop a .txt, .docx or .pdf file." },
        { name: "Read the counts", text: "Words, characters, sentences, paragraphs and reading time update as you type." },
        { name: "Keep editing", text: "Nothing is saved or sent anywhere; close the tab when you're done." },
      ],
      "color-convert": [
        { name: "Enter a color", text: "Type a HEX code like #0066ff, or rgb(0, 102, 255), or hsl(216, 100%, 50%)." },
        { name: "See every format", text: "HEX, RGB and HSL appear instantly with a swatch." },
        { name: "Copy", text: "Copy the format your CSS, design tool or code needs." },
      ],
      "timestamp-convert": [
        { name: "Enter a timestamp or date", text: "Paste a Unix timestamp in seconds or milliseconds, or pick a date." },
        { name: "Read the result", text: "See it in UTC, your local time, ISO 8601, and how long ago it was." },
        { name: "Copy", text: "Copy whichever value you need." },
      ],
    };
    return { title: `How to use the ${h1.toLowerCase()}`, steps: textSteps[tool.id] ?? [] };
  }

  const many = tool.multi ? "files" : "file";
  const drop: HowToStep = {
    name: tool.multi ? `Add your ${page.from === "files" ? "" : `${from} `}files` : `Add your ${from} ${many}`,
    text:
      mode === "device"
        ? `Drop ${tool.multi ? "them" : "it"} on the box above or choose from your device. Nothing is uploaded.`
        : `Drop ${tool.multi ? "them" : "it"} on the box above or choose from your device (up to ${TOOL_LIMITS.anon_server_mb} MB each).`,
  };
  const finish: HowToStep = {
    name: "Download",
    text:
      mode === "device"
        ? "Your file is ready as soon as it's done. Save it, then convert another."
        : "When the server finishes, download your file. Our copy is deleted within one hour.",
  };
  let middle: HowToStep;
  switch (tool.id) {
    case "compress-video":
    case "compress-image":
    case "compress-pdf":
      middle = { name: "Pick a size", text: "Small, Balanced or High quality. Balanced suits most uses." };
      break;
    case "resize-image":
      middle = { name: "Pick the longest side", text: "1080 px for social posts, 1920 px for screens, 4096 px for print." };
      break;
    case "trim-media":
      middle = { name: "Set start and end", text: "Type the times as minutes:seconds, like 0:12 and 1:05." };
      break;
    case "split-pdf":
      middle = { name: "Choose pages", text: "Type pages like 1-3, 5 to extract them, or leave it empty to split every page." };
      break;
    case "merge-pdf":
      middle = { name: "Put them in order", text: "Files are merged in the order shown; use the arrows to reorder." };
      break;
    case "zip-files":
      middle = { name: "Check the list", text: "Add or remove files until the list is right." };
      break;
    case "unzip":
      middle = { name: "Open it", text: "Press Unzip to list what's inside." };
      break;
    case "remove-background":
      middle = { name: "Start", text: "Press Remove background. The subject is cut out automatically." };
      break;
    default:
      middle = {
        name: `Choose ${to}`,
        text: tool.options.length
          ? `${to} is already selected. Change the format or quality if you need to, then press Convert.`
          : `${to} is already selected. Press Convert.`,
      };
  }
  const verb = tool.converter || tool.id === "pdf-to-images" || tool.id === "images-to-pdf" || tool.id === "office-to-pdf" || tool.id === "data-convert"
    ? `How to convert ${from} to ${to}`
    : `How to ${h1.charAt(0).toLowerCase()}${h1.slice(1)}`;
  return { title: verb, steps: [drop, middle, finish] };
}

function qualityAnswer(page: ToolPage, mode: WebRunMode): FaqItem | null {
  const to = toLabel(page);
  switch (page.tool.id) {
    case "video-to-audio":
    case "audio-convert":
      return {
        q: "Will the sound quality drop?",
        a:
          page.to === "wav" || page.to === "flac"
            ? `${to} is lossless, so the audio is kept exactly as it was decoded from the source. Files are larger than MP3.`
            : `${to} is a compressed format. Pick 320 kbps for music; the default 192 kbps is fine for speech and most listening. Converting can't add back detail the source didn't have.`,
      };
    case "video-convert":
      return {
        q: "Will the video lose quality?",
        a: "Video is converted with ffmpeg on the Jokuh server. Changing format re-encodes the video, so expect a small change; nothing is cropped, watermarked or shortened.",
      };
    case "compress-video":
      return {
        q: "How much smaller will it get?",
        a: "It depends on the video. Phone recordings often shrink a lot; videos that are already compressed shrink less. Small is for messaging, High keeps the most detail.",
      };
    case "trim-media":
      return { q: "Is the video re-encoded?", a: "Only what's needed to cut at the exact times you set. The output keeps the original format." };
    case "video-to-gif":
      return {
        q: "Why is my GIF so large?",
        a: "GIF is an old format with only 256 colors per frame and no modern compression. Keep clips short and pick 320 or 480 px wide for small files.",
      };
    case "image-convert":
      if (mode === "server") {
        return {
          q: "Will the photo lose quality?",
          a: `It's converted at high quality on the Jokuh server and keeps its full size.${page.to === "jpg" ? " JPG files are usually smaller than the original, with no visible difference." : ""}`,
        };
      }
      return page.to === "png"
        ? { q: "Will the image lose quality?", a: "No. PNG is lossless, so every pixel is kept. PNG files are usually larger than JPG." }
        : {
            q: "Will the image lose quality?",
            a: `${to} is saved at 92% quality, which looks the same as the original for photos.${page.to === "jpg" ? " JPG has no transparency, so transparent areas become white." : ""}`,
          };
    case "compress-image":
      return {
        q: "How does compression work?",
        a: "JPG and WebP are re-saved at a lower quality (Small 60%, Balanced 75%, High 88%). PNG keeps its exact size and transparency but uses fewer colors (Small 64, Balanced 256). If the result isn't smaller, you get the original back.",
      };
    case "resize-image":
      return { q: "Will it enlarge small images?", a: "No. Images already smaller than the size you pick are left at their size, so they never get blurry." };
    case "remove-background":
      return {
        q: "How good is the cutout?",
        a: "It uses an open-source segmentation model and works best on one clear subject: people, products, pets. Fine hair and glass may need a touch-up.",
      };
    case "images-to-pdf":
      return {
        q: "Are the images compressed?",
        a: "JPG and PNG images are placed in the PDF as they are, without re-compression. Each image gets its own A4 page, fitted to the page.",
      };
    case "merge-pdf":
    case "split-pdf":
      return { q: "Does it change my pages?", a: "No. Pages are copied exactly: text stays selectable and nothing is re-compressed." };
    case "pdf-to-images":
      return {
        q: "What resolution are the images?",
        a: `Each page is rendered at 144 DPI (twice screen size), sharp enough to read and share. Several pages come as one ZIP of ${to} files.`,
      };
    case "compress-pdf":
      return {
        q: "Will text get blurry?",
        a: "No. Only the images inside the PDF are recompressed; text and vector graphics stay sharp.",
      };
    case "pdf-ocr":
      return {
        q: "Which languages are recognised?",
        a: "English and the most common world languages, using the open-source Tesseract engine. Clear, straight scans give the best results.",
      };
    case "office-to-pdf":
      return {
        q: "Will it look the same?",
        a: "Documents are converted with LibreOffice with macros turned off. Layout is kept; fonts that aren't available are replaced with close matches.",
      };
    case "data-convert":
      return page.from === "xlsx"
        ? { q: "What about several sheets and formulas?", a: "The first sheet is converted. Formulas export the last value Excel saved." }
        : { q: "Are numbers and dates kept?", a: "Values are copied exactly as text. Numbers become number cells in Excel; leading zeros (like ZIP codes) stay as text." };
    case "zip-files":
      return { q: "Is there a size limit?", a: "Only your device's memory. Files are packed in your browser, so nothing is uploaded." };
    case "unzip":
      return {
        q: "Are there any limits?",
        a: `Up to ${TOOL_LIMITS.unzip_max_entries.toLocaleString("en-US")} files and ${Math.round(TOOL_LIMITS.unzip_max_out_mb / 1024)} GB unpacked. Archives that expand more than ${TOOL_LIMITS.unzip_max_ratio}× are refused to protect your device. Password-protected ZIPs aren't supported.`,
      };
    default:
      return null;
  }
}

function faqFor(page: ToolPage, mode: WebRunMode): FaqItem[] {
  const tool = page.tool;
  const items: FaqItem[] = [];
  items.push({
    q: "Is it free?",
    a: tool.kind === "text" ? "Yes. No sign-up, no ads, no email required." : "Yes. No sign-up, no ads, no watermark, no email required.",
  });
  if (tool.kind === "text" && !page.tool.accepts.some((a) => a === "*")) {
    items.push({
      q: "Is my text sent anywhere?",
      a: `No. It runs entirely in your browser. ${PRIVACY_LINE}`,
    });
  } else if (mode === "device") {
    items.push({
      q: "Are my files private?",
      a: `Yes. This tool runs entirely in your browser, so your files are never uploaded. ${PRIVACY_LINE}`,
    });
    items.push({
      q: "How big can my files be?",
      a: "There's no upload, so no upload limit. Very large files are limited by your device's memory; phones handle less than computers.",
    });
  } else {
    items.push({
      q: "Are my files private?",
      a: `${PRIVACY_LINE} Files are sent over an encrypted connection and only you get the download link.`,
    });
    items.push({
      q: "How big can my files be?",
      a: `Up to ${TOOL_LIMITS.anon_server_mb} MB per file and ${TOOL_LIMITS.anon_jobs_per_hour} conversions an hour without an account. In the Jokuh app it's up to ${Math.round(TOOL_LIMITS.user_server_mb / 1024)} GB per file and ${TOOL_LIMITS.user_jobs_per_hour} an hour, and many conversions run on your phone or computer instead.`,
    });
  }
  const quality = qualityAnswer(page, mode);
  if (quality) items.push(quality);
  if (page.tool.id === "image-convert" && (page.from === "heic" || page.from === "avif")) {
    items.splice(1, 0, {
      q: `Why does ${formatLabel(page.from)} need the server?`,
      a: `Most browsers can't open ${formatLabel(page.from)} photos, so they're converted on the Jokuh server. JPG, PNG and WebP files convert right in your browser.`,
    });
  }
  items.push({
    q: "Does it work on iPhone and Android?",
    a: "Yes, in any modern browser. In the Jokuh app you can also attach a file to the prompt bar and just say what you want.",
  });
  return items;
}

function promptExample(page: ToolPage): string {
  const to = page.to;
  switch (page.tool.id) {
    case "compress-video":
    case "compress-image":
    case "compress-pdf":
      return "compress";
    case "merge-pdf":
      return "merge these";
    case "split-pdf":
      return "split pages 1-3";
    case "trim-media":
      return "trim 0:10 to 0:45";
    case "remove-background":
      return "remove background";
    case "resize-image":
      return "resize to 1080";
    case "zip-files":
      return "zip these";
    case "unzip":
      return "unzip";
    case "qr-code":
      return "qr jokuh.com";
    case "password":
      return "password";
    case "hash":
      return page.slug === "md5-hash" ? "md5" : "sha256";
    case "base64":
      return "base64";
    case "word-count":
      return "word count";
    case "color-convert":
      return "#0066ff";
    case "timestamp-convert":
      return "1760486400";
    case "pdf-ocr":
      return page.to === "txt" ? "extract text" : "make this searchable";
    case "office-to-pdf":
    case "images-to-pdf":
      return "make this a pdf";
    default:
      return to === "xlsx" ? "excel" : to;
  }
}

export function toolPageCopy(page: ToolPage): ToolPageCopy {
  const mode = pageRunMode(page);
  const h1 = pageH1(page);
  const job = jobPhrase(page);
  const free = page.tool.kind === "text" ? "Free, instant, no sign-up." : "Free, no sign-up, no ads.";
  const where =
    page.tool.kind === "text"
      ? "Runs in your browser."
      : mode === "device"
        ? "Runs in your browser, so your files never leave your device."
        : `Files up to ${TOOL_LIMITS.anon_server_mb} MB, deleted from our server within one hour.`;
  const how = stepsFor(page, mode, h1);
  let description = `${job}. ${free} ${where}`;
  if (description.length > 158) description = `${job}. ${free}`;
  return {
    h1,
    metaTitle: `${h1} — Free, no sign-up | Jokuh`,
    description,
    intro: `${job}. ${free}`,
    runLine: page.tool.kind === "text" ? "Runs in your browser. Nothing you type is sent anywhere." : runLine(mode, page.tool.multi),
    howToTitle: how.title,
    steps: how.steps,
    faq: faqFor(page, mode),
    promptExample: promptExample(page),
  };
}

/** Up to `count` related pages: other pages of the same tool first, then the same category, then popular ones. */
export function relatedPages(page: ToolPage, count = 6): ToolPage[] {
  const out: ToolPage[] = [];
  const push = (candidate: ToolPage) => {
    if (candidate.slug !== page.slug && !out.some((p) => p.slug === candidate.slug) && out.length < count) out.push(candidate);
  };
  TOOL_PAGES.filter((p) => p.tool.id === page.tool.id).slice(0, 3).forEach(push);
  TOOL_PAGES.filter((p) => p.tool.category === page.tool.category && p.tool.id !== page.tool.id).forEach((candidate) => {
    // One page per related tool keeps the list varied.
    if (!out.some((p) => p.tool.id === candidate.tool.id)) push(candidate);
  });
  for (const slug of POPULAR_SLUGS) {
    const candidate = TOOL_PAGES.find((p) => p.slug === slug);
    if (candidate) push(candidate);
  }
  return out;
}

/** Shown first on /tools and used to fill related lists. */
export const POPULAR_SLUGS = [
  "heic-to-jpg",
  "mp4-to-mp3",
  "merge-pdf",
  "png-to-jpg",
  "compress-image",
  "jpg-to-pdf",
  "compress-pdf",
  "pdf-to-jpg",
  "qr-code-generator",
];

export const TOOLS_INDEX_COPY = {
  h1: "Free file tools",
  metaTitle: "Free file converter and tools — no sign-up, no ads | Jokuh",
  description:
    "Convert video, audio, images, PDFs and spreadsheets for free. No sign-up, no ads. Most tools run in your browser, so your files never leave your device.",
  intro:
    "Convert, compress and edit files without signing up or watching ads. Most tools run right in your browser, so your files never leave your device.",
};

/** One-line card summary on the /tools grid. */
export function pageCardLine(page: ToolPage): string {
  return jobPhrase(page);
}

/** Primary button label in the tool card ("Convert to MP3", "Merge PDFs"). */
export function primaryActionLabel(tool: ToolDef, output: string): string {
  switch (tool.id) {
    case "compress-video":
    case "compress-image":
    case "compress-pdf":
      return "Compress";
    case "trim-media":
      return "Trim";
    case "resize-image":
      return "Resize";
    case "remove-background":
      return "Remove background";
    case "merge-pdf":
      return "Merge PDFs";
    case "split-pdf":
      return "Split PDF";
    case "zip-files":
      return "Make ZIP";
    case "unzip":
      return "Unzip";
    case "pdf-ocr":
      return output === "txt" ? "Extract text" : "Make searchable";
    case "images-to-pdf":
      return "Make PDF";
    default:
      return `Convert to ${formatLabel(output)}`;
  }
}
