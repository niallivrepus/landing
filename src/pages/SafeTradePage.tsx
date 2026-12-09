/**
 * **Purpose:** `/trade/<id>#k=<invite code>`: the page someone lands on when a seller sends them a Safe trade link
 * and the app did not open it. One calm card: who invited you, what the trade is, how it works, and two ways on
 * (open the app, or get it). Private link: noindex, generic title, nothing about the trade in the first HTML.
 * **Connects to:** `lib/safe-trade-peek.ts` (the read), `styles/safe-trade.css`, route in `App.tsx`, `/trade` in
 * `server/static-middleware.ts` and `data/route-meta.ts`, `/trade/*` in the apple-app-site-association.
 * **Copy rules:** plain words, no em or en dashes, nothing claimed beyond what the trade itself says.
 */
import { useTheme } from "@jokuh/gooey";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { MarketingPageFrame, SquircleBox } from "../components/system";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import {
  inviteTokenFromHash,
  isTradeId,
  peekSafeTrade,
  safeTradeAppLink,
  sellerPhotoUrls,
  type SafeTradePeek,
  type SafeTradeSeller,
} from "../lib/safe-trade-peek";
import "../styles/gooey-home.css";
import "../styles/safe-trade.css";

/** Same destination as every "Download" on the site: the Get Jokuh sheet on the homepage (`GET_JOKUH_HREF`). */
const GET_JOKUH_HREF = "/?get=1";

/** A fast answer never flashes a skeleton: the card stays empty for this long first. */
const SKELETON_DELAY_MS = 300;

const HOW_IT_WORKS = [
  "You lock the money. It is held, not sent.",
  "They deliver. You check it.",
  "You accept and it is released. If something is wrong, you can say so and it gets reviewed.",
] as const;

/**
 * The Jokuh squircle for every shape on the page: the site's shared `SquircleBox` (true superellipse from Gooey's
 * `createSquirclePath`, full corner smoothing). The fill is clipped to the path and the rim is stroked on the same
 * path, so the edge follows the outline. Same use as the town cards on the Gooey home (`GooTownSection`).
 */
function Squircle({
  radius,
  className,
  fillClassName,
  children,
}: {
  radius: number;
  className?: string;
  fillClassName: string;
  children?: ReactNode;
}) {
  return (
    <SquircleBox
      radius={radius}
      className={className}
      fillClassName={`st-sq__fill ${fillClassName}`}
      rimClassName="st-sq__rim"
      shadowClassName="st-sq__shadow"
      fillStyle={{ borderRadius: radius }}
    >
      {children}
    </SquircleBox>
  );
}

const CARD_RADIUS = 40;
const PANEL_RADIUS = 28;
const AVATAR_RADIUS = 26;

type AvailableTrade = Extract<SafeTradePeek, { available: true }>;

function useNoIndex() {
  useEffect(() => {
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]') ?? document.createElement("meta");
    robots.name = "robots";
    const previous = robots.content;
    robots.content = "noindex,nofollow";
    if (!robots.parentElement) document.head.appendChild(robots);
    return () => {
      robots.content = previous;
    };
  }, []);
}

function sellerName(seller: SafeTradeSeller): string {
  return seller.displayName.toLowerCase() === seller.username.toLowerCase()
    ? `@${seller.username}`
    : seller.displayName;
}

function formatAmount(amount: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(amount);
}

/** "today", "tomorrow", or a short date like "Fri, Dec 12" (with the year when it is not this year). */
function friendlyDue(iso: string): string {
  const due = new Date(iso);
  const now = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(due) - startOf(now)) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(due.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  }).format(due);
}

/** The seller's photo, or their initial when there is none, it is masked, or it does not load. */
function SellerAvatar({ seller }: { seller: SafeTradeSeller }) {
  const urls = seller.photoMasked ? [] : sellerPhotoUrls(seller.photoPath);
  const [attempt, setAttempt] = useState(0);
  const src = urls[attempt];
  const initial = (seller.displayName || seller.username).replace(/^@/, "").charAt(0).toUpperCase();

  return (
    <div className="st-avatar" aria-hidden>
      <Squircle radius={AVATAR_RADIUS} fillClassName="st-avatar__fill">
        {src ? (
          <img
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setAttempt((n) => n + 1)}
          />
        ) : (
          initial
        )}
      </Squircle>
    </div>
  );
}

function GetJokuhLink() {
  return (
    <Link className="st-pill st-pill--quiet" to={GET_JOKUH_HREF}>
      Get Jokuh
    </Link>
  );
}

function TradeCard({ trade, appLink }: { trade: AvailableTrade; appLink: string }) {
  const testMoney = trade.currency.toUpperCase() === "TEST";

  return (
    <article className="st-card-wrap st-card--in" aria-labelledby="st-title">
      <Squircle radius={CARD_RADIUS} fillClassName="st-card">
        <header className="st-head">
          <SellerAvatar seller={trade.seller} />
          <h1 id="st-title" className="st-title">
            {sellerName(trade.seller)} invited you to a Safe trade
          </h1>
        </header>

        <section aria-label="The trade">
          <Squircle radius={PANEL_RADIUS} fillClassName="st-what">
            <p className="st-kind">{trade.kind === "job" ? "A job" : "Something digital"}</p>
            <h2 className="st-what__title">{trade.title}</h2>

            {trade.checklist.length > 0 ? (
              <ul className="st-checklist">
                {trade.checklist.map((item, index) => (
                  <li key={`${index}-${item}`}>{item}</li>
                ))}
              </ul>
            ) : null}

            {trade.revisions > 0 ? (
              <p className="st-meta">
                Up to {trade.revisions} {trade.revisions === 1 ? "change" : "changes"}
              </p>
            ) : null}

            <div className="st-money">
              <p className="st-amount">
                {formatAmount(trade.amount)}
                {testMoney ? null : <span className="st-amount__unit"> {trade.currency}</span>}
              </p>
              {testMoney ? <span className="st-chip">Test money</span> : null}
            </div>
            <p className="st-due">Due {friendlyDue(trade.dueAt)}</p>
          </Squircle>
        </section>

        <ol className="st-steps" aria-label="How it works">
          {HOW_IT_WORKS.map((line, index) => (
            <li key={line}>
              <span className="st-steps__num" aria-hidden>
                {index + 1}
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ol>

        <div className="st-actions">
          <a className="st-pill st-pill--go" href={appLink}>
            Open in Jokuh
          </a>
          <GetJokuhLink />
          <p className="st-note">New here? Get Jokuh, then open this link again.</p>
        </div>
      </Squircle>
    </article>
  );
}

function NotAvailableCard() {
  return (
    <article className="st-card-wrap st-card--in" aria-labelledby="st-title">
      <Squircle radius={CARD_RADIUS} fillClassName="st-card">
        <header className="st-head">
          <h1 id="st-title" className="st-title">
            This trade is not available.
          </h1>
          <p className="st-sub">It may have been taken, called off, or the link is incomplete.</p>
        </header>
        <div className="st-actions">
          <GetJokuhLink />
        </div>
      </Squircle>
    </article>
  );
}

function SkeletonCard({ visible }: { visible: boolean }) {
  return (
    <div className="st-card-wrap st-card--skeleton" data-visible={visible ? "true" : "false"} aria-hidden>
      <Squircle radius={CARD_RADIUS} fillClassName="st-card st-card--bones">
        <SquircleBox radius={AVATAR_RADIUS} className="st-bone-box st-bone-box--avatar" fillClassName="st-bone" />
        <span className="st-bone st-bone--line" style={{ width: "78%" }} />
        <span className="st-bone st-bone--line" style={{ width: "52%" }} />
        <SquircleBox radius={PANEL_RADIUS} className="st-bone-box st-bone-box--block" fillClassName="st-bone" />
        <span className="st-bone st-bone--line" style={{ width: "88%" }} />
        <span className="st-bone st-bone--line" style={{ width: "70%" }} />
        <span className="st-bone st-bone--pill" />
        <span className="st-bone st-bone--pill" />
      </Squircle>
    </div>
  );
}

export function SafeTradePage() {
  useDocumentTitle("Safe trade on Jokuh");
  useNoIndex();

  const { id } = useParams<{ id: string }>();
  const { hash } = useLocation();
  const { resolvedTheme } = useTheme();
  const scheme = resolvedTheme === "light" ? "light" : "dark";

  // The invite code stays in memory and in the fragment. It is never put in a query string or logged.
  const token = inviteTokenFromHash(hash);
  const canAsk = isTradeId(id) && Boolean(token);

  const [answer, setAnswer] = useState<SafeTradePeek | null>(canAsk ? null : { available: false });
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    if (!canAsk) {
      setAnswer({ available: false });
      return;
    }
    setAnswer(null);
    setShowSkeleton(false);
    const controller = new AbortController();
    const timer = window.setTimeout(() => setShowSkeleton(true), SKELETON_DELAY_MS);
    void peekSafeTrade(id, token, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      window.clearTimeout(timer);
      setAnswer(result);
    });
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [canAsk, id, token]);

  return (
    <MarketingPageFrame theme={scheme} footer={null}>
      <div className="gh st" data-scheme={scheme}>
        <Link className="st-brand" to="/" aria-label="Jokuh home">
          <img
            src={scheme === "light" ? "/brand/jokuh-logomark-black.svg" : "/brand/jokuh-logomark-white.svg"}
            alt=""
            width={38}
            height={22}
          />
        </Link>

        <div className="st-stage" aria-live="polite" aria-busy={answer === null}>
          {answer === null ? (
            <SkeletonCard visible={showSkeleton} />
          ) : answer.available && isTradeId(id) && token ? (
            <TradeCard trade={answer} appLink={safeTradeAppLink(id, token)} />
          ) : (
            <NotAvailableCard />
          )}
        </div>
      </div>
    </MarketingPageFrame>
  );
}
