import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="container-elayono py-20 sm:py-28 max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Privacy Policy</h1>
      <p className="mt-6 text-base leading-relaxed text-slate">
        This is placeholder text for the Elayono Global privacy policy. Replace this page with
        your full policy, covering what information is collected (e.g. through the newsletter,
        prayer request and contact forms), how it is used and stored, and how visitors can
        request access to or deletion of their data.
      </p>
      <h2 className="mt-10 text-xl font-bold text-ink">Website visits</h2>
      <p className="mt-3 text-base leading-relaxed text-slate">
        We keep a record of visits to understand how the website is used: the pages opened, the
        time, the country suggested by your device&apos;s time zone, the type of device and
        browser, and the website you came from. A random number saved in your browser lets us
        recognise repeat visits. We do not save your name or IP address with these records, and
        we delete them after 12 months.
      </p>
    </div>
  );
}
