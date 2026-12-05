import React from "react";
import { Link } from "react-router-dom";
import { NoticeCard } from "../components/NoticeCard";

export function Board({ notices = [] }) {
  // Calculate quick stats dynamically from notices
  const openCount = notices.filter((n) => n.status?.toLowerCase() === "open").length;
  const returnedCount = notices.filter((n) => n.status?.toLowerCase() === "returned").length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      {/* Hero Banner Section */}
      <section className="border-2 border-ink bg-surface">
        <div className="border-b-2 border-ink bg-ink px-6 py-3">
          <p className="font-display text-[11px] uppercase tracking-[0.3em] text-paper/60">
            Campus notice board &middot; {new Date().toLocaleDateString()}
          </p>
        </div>
        <div className="grid gap-8 px-6 py-10 lg:grid-cols-[1.2fr_1fr] lg:px-10 lg:py-14">
          <div>
            <h1 className="font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight text-ink sm:text-6xl">
              Somebody
              <br />
              has it.
            </h1>
            <p className="mt-5 max-w-md text-base text-ink/75">
              Nine hundred things go missing on this campus every term and almost
              all of them are sitting in a drawer two buildings away. Put up a
              notice. Somebody reads it.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/report?type=lost"
                className="inline-flex items-center justify-center gap-2 rounded bg-brand-600 px-4 py-2.5 font-display text-sm font-semibold uppercase tracking-wide text-white transition hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                I lost something
              </Link>
              <Link
                to="/report?type=found"
                className="inline-flex items-center justify-center gap-2 rounded border-2 border-ink bg-surface px-4 py-2.5 font-display text-sm font-semibold uppercase tracking-wide text-ink transition hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                I found something
              </Link>
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-4 self-start border-l-0 lg:border-l lg:border-line lg:pl-8">
            <div>
              <dt className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Open
              </dt>
              <dd className="mt-1 font-display text-3xl font-bold tabular-nums text-ink">
                {openCount}
              </dd>
            </div>
            <div>
              <dt className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Returned
              </dt>
              <dd className="mt-1 font-display text-3xl font-bold tabular-nums text-ink">
                {returnedCount}
              </dd>
            </div>
            <div>
              <dt className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                This week
              </dt>
              <dd className="mt-1 font-display text-3xl font-bold tabular-nums text-ink">
                {notices.filter(n => Date.now() - new Date(n.createdAt).getTime() <= 7*86400000).length}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Newest Notices Section */}
      <section className="mt-12">
        <div className="flex items-end justify-between gap-4 border-b-2 border-ink pb-3">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-ink">
            Newest notices
          </h2>
          <Link
            to="/browse"
            className="font-display text-sm font-semibold uppercase tracking-wide text-brand-700 underline underline-offset-4"
          >
            See the whole board
          </Link>
        </div>
        <ul className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {notices.length > 0 ? (
            notices.slice(0, 3).map((notice) => (
              <NoticeCard key={notice.id} notice={notice} />
            ))
          ) : (
            <li className="border border-dashed border-line p-6">No notices yet. Post the first one.</li>
          )}
        </ul>
      </section>

      {/* Instructional Steps Section */}
      <section className="mt-14 border-2 border-dashed border-ink/25 bg-surface/60 p-8">
        <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-ink">
          How a thing gets home
        </h2>
        <ol className="mt-5 grid gap-6 sm:grid-cols-3">
          <li>
            <span className="font-display text-3xl font-bold text-brand-600">
              1
            </span>
            <h3 className="mt-1 font-display text-lg font-bold uppercase tracking-tight text-ink">
              Someone posts it
            </h3>
            <p className="mt-1.5 text-sm text-muted">
              A notice for a thing lost, or a thing found and handed in.
            </p>
          </li>
          <li>
            <span className="font-display text-3xl font-bold text-brand-600">
              2
            </span>
            <h3 className="mt-1 font-display text-lg font-bold uppercase tracking-tight text-ink">
              The board suggests a match
            </h3>
            <p className="mt-1.5 text-sm text-muted">
              Same category, nearby, within a few days of each other.
            </p>
          </li>
          <li>
            <span className="font-display text-3xl font-bold text-brand-600">
              3
            </span>
            <h3 className="mt-1 font-display text-lg font-bold uppercase tracking-tight text-ink">
              The finder decides
            </h3>
            <p className="mt-1.5 text-sm text-muted">
              A claim has to be approved by whoever posted it. Never first click
              wins.
            </p>
          </li>
        </ol>
      </section>
    </main>
  );
}