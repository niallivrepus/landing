/**
 * **Purpose:** Short public page backing the homepage “E2EE by default” claim —
 * keys stay on device, OO only sees what you allow, then a path to the Privacy Policy.
 * **Connects to:** `/security` route in `App.tsx`, `ProductDemoSection` privacy power,
 * footer/sitemap via `rigid-sitemap.ts` and `brand-taxonomy.ts`, `/privacy`, the OO encrypted-group figure
 * (`FigureEmbed` → `public/figures/oo-e2ee-vault/`; its caption is the only claim it adds).
 */
import { cn } from "@jokuh/gooey";
import { TERTIARY_PAGE_SHELL, TertiaryPageHero } from "../components/system";
import { CompanyPageLayout } from "../components/CompanyPageLayout";
import { FigureEmbed } from "../components/FigureEmbed";
import { SiteLink } from "../components/SiteLink";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const bodyText = "font-sans text-[15px] leading-relaxed text-light-space/60 light:text-zinc-600";
const linkClass = "rounded-sm text-[var(--color-blue-4)] transition-colors hover:underline";

/** Renders the /security explainer using the same tertiary company layout as Support. */
export function SecurityPage() {
  useDocumentTitle("Security · Jokuh");

  return (
    <CompanyPageLayout>
      <>
        <TertiaryPageHero
          eyebrow="Trust"
          title="Security"
          intro="Direct messages are end-to-end encrypted by default. OO is on in chats by default and reads along so it can help. Here is exactly what is and isn't covered."
        />

        <div className={cn(TERTIARY_PAGE_SHELL, "space-y-12 pb-24")}>
          <section className="scroll-mt-24 max-w-[720px] space-y-4">
            <h2 className="font-sans text-xl font-semibold tracking-[0em] text-light-space light:text-zinc-950 md:text-2xl">
              Encrypted direct messages
            </h2>
            <p className={bodyText}>
              Direct messages are end-to-end encrypted by default. Each message is sealed on the
              sender&apos;s device, and message keys are kept in each device&apos;s keychain.
            </p>
            <p className={bodyText}>
              OO is on in chats by default. It joins the chat as a member with its own key, so it can read
              along and help, which means Jokuh can read chats OO is in. You can turn OO off in Settings.
              The figure below shows what that means, and what happens when it is removed.
            </p>
            <FigureEmbed id="oo-e2ee-vault" className="pt-4" />
          </section>

          <section className="scroll-mt-24 max-w-[720px] space-y-4">
            <h2 className="font-sans text-xl font-semibold tracking-[0em] text-light-space light:text-zinc-950 md:text-2xl">
              What OO can see
            </h2>
            <p className={bodyText}>
              OO is the intelligence inside Jokuh. It reads along in chats it is on in, and works with the
              calls, notes, and files you bring to it. To answer, it sends the context it needs to
              third-party cloud models. Your context stays in your account, not another person&apos;s
              workspace.
            </p>
          </section>

          <section className="scroll-mt-24 max-w-[720px] space-y-4">
            <h2 className="font-sans text-xl font-semibold tracking-[0em] text-light-space light:text-zinc-950 md:text-2xl">
              What is not end-to-end encrypted
            </h2>
            <p className={bodyText}>
              Group calls, Meet calls, Jokuh Mail, and Spine are not end-to-end encrypted. They are
              private to your account and protected in transit and at rest on our servers. Our servers
              also see the metadata needed to deliver messages, such as who is in a chat and when.
            </p>
          </section>

          <section className="scroll-mt-24 max-w-[720px] space-y-4">
            <h2 className="font-sans text-xl font-semibold tracking-[0em] text-light-space light:text-zinc-950 md:text-2xl">
              Privacy Policy
            </h2>
            <p className={bodyText}>
              How we collect and retain account data is in the{" "}
              <SiteLink href="/privacy" className={linkClass}>
                Privacy Policy
              </SiteLink>
              .
            </p>
          </section>
        </div>
      </>
    </CompanyPageLayout>
  );
}
