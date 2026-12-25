import {
  ArchiveIcon,
  ArrowLeftIcon,
  BellIcon,
  ChartLineUpIcon,
  ClockIcon,
  DevicesIcon,
  DownloadSimpleIcon,
  EnvelopeSimpleIcon,
  GearIcon,
  LaptopIcon,
  MagnifyingGlassIcon,
  WarningOctagonIcon,
} from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { Button, buttonVariants } from "../ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { NativeSelect } from "../ui/native-select";
import { Skeleton } from "../ui/skeleton";
import { StatusWord } from "../ui/status-word";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { AppShell, BulkActionBar } from "./app-shell";
import { DetailPage } from "./detail-page";
import { FactStrip } from "./fact-strip";
import { HealthBanner } from "./health-banner";
import { type ListFilter, ListPage, type ListRow } from "./list-page";
import { SettingsPage } from "./settings-page";

const meta = {
  title: "Blocks/AppShell",
  component: AppShell,
  parameters: { layout: "fullscreen" },
  excludeStories: ["Workbench"],
  args: { productName: "BrewMDM", nav: [], title: "Devices" },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

const samples: [string, "ok" | "fail" | "warn" | "info", string, string, string][] = [
  ["Studio Mac 14", "fail", "FileVault off, macOS out of date", "26.1", "8 min ago"],
  ["Studio Mac 21", "ok", "Checks passed", "26.1", "3 min ago"],
  ["Lab Mac", "warn", "No check-in for 27 hours", "26.1", "27 h ago"],
  ["Studio Mac 08", "fail", "Policy assigned, not applied", "26.0.1", "14 min ago"],
  ["Lab Mac 02", "info", "Awaiting evaluation", "26.1", "2 h ago"],
  ["Studio Mac 23", "info", "Awaiting evaluation", "26.1", "20 min ago"],
  ["Studio Mac 32", "info", "Awaiting evaluation", "26.1", "22 min ago"],
  ["Lab Mac 04", "warn", "No check-in for 36 hours", "26.0.1", "36 h ago"],
  ["Studio Mac 40", "info", "Awaiting evaluation", "26.1", "53 min ago"],
  ["Lab Mac 05", "info", "Awaiting evaluation", "26.1", "8 min ago"],
  ["Lab Mac 06", "info", "Awaiting evaluation", "26.1", "26 min ago"],
  ["Studio Mac 41", "info", "Awaiting evaluation", "26.1", "1 h ago"],
  ["Lab Mac 07", "info", "Awaiting evaluation", "26.1", "4 min ago"],
  ["Lab Mac 08", "info", "Awaiting evaluation", "26.1", "10 min ago"],
  ["Lab Mac 09", "info", "Awaiting evaluation", "26.1", "15 min ago"],
  ["Studio Mac 44", "info", "Awaiting evaluation", "26.0.1", "40 min ago"],
];
const devices: ListRow[] = samples.map(([identifier, status, detail, os, seen], index) => ({
  id: String(index),
  identifier,
  status,
  owner: detail,
  facts: { os: { value: os }, seen: { value: seen } },
  statusLabel: {
    ok: "Compliant",
    warn: "Stale check-in",
    fail: "Non-compliant",
    info: "Not evaluated",
  }[status],
  warning: "age",
  online: status !== "warn",
  href: `#device-${index}`,
  icon: <LaptopIcon weight="duotone" size={20} />,
}));

const sources: ListRow[] = [
  {
    id: "unknown",
    identifier: "Unknown",
    status: "warn",
    statusLabel: "Unrecognised",
    owner: "100",
    online: true,
    facts: { aligned: { value: "0" } },
  },
  {
    id: "transactional",
    identifier: "Transactional",
    status: "fail",
    statusLabel: "Not aligned",
    owner: "60",
    online: true,
    facts: { aligned: { value: "0" } },
  },
  {
    id: "forwarder",
    identifier: "Forwarder",
    status: "info",
    statusLabel: "Mixed",
    owner: "96",
    online: true,
    facts: { aligned: { value: "84" } },
  },
];

function Search({
  destinations,
  go,
}: {
  destinations: { label: string; href: string }[];
  go: (href: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"]:not([data-closed])')
      ) {
        event.preventDefault();
        setOpen(true);
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <>
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+k Control+k"
        onClick={() => setOpen(true)}
      >
        <MagnifyingGlassIcon weight="duotone" aria-hidden />
        Search
        <kbd className="ml-6 hidden rounded-sm border border-border px-1 text-xs @4xl/shell:block">
          ⌘ K
        </kbd>
      </Button>
      <CommandDialog
        title="Search"
        description="Find a section or record"
        open={open}
        onOpenChange={setOpen}
      >
        <Command label="Find a section or record">
          <CommandInput placeholder="Find a section or record" />
          <CommandList>
            <CommandEmpty>No matches. Try a shorter search.</CommandEmpty>
            {destinations.map((item) => (
              <CommandItem
                key={item.href}
                onSelect={() => {
                  setOpen(false);
                  go(item.href);
                }}
              >
                {item.label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

function Selection({
  rows,
  clear,
  analytics,
}: {
  rows: ListRow[];
  clear: () => void;
  analytics: boolean;
}) {
  const cancel = React.useRef<HTMLButtonElement>(null);
  const [message, setMessage] = React.useState("");
  const verb = analytics ? "Archive" : "Retire";
  const scope = rows.length + (analytics ? " source" : " device") + (rows.length === 1 ? "" : "s");
  const consequence = analytics
    ? "These sources would leave the active list."
    : "These devices would leave the managed fleet.";
  const safe = analytics
    ? "Your reports would stay available."
    : "Previous changes would stay in place.";
  return (
    <BulkActionBar count={`${scope} selected`} consequence={consequence} safe={safe}>
      <span role="status">{message}</span>
      <Button variant="outline" onClick={clear}>
        Clear selection
      </Button>
      <Dialog>
        <DialogTrigger render={<Button variant="destructive" />} onClick={() => setMessage("")}>
          <ArchiveIcon weight="duotone" aria-hidden />
          {verb}
        </DialogTrigger>
        <DialogContent
          initialFocus={cancel}
          showCloseButton={false}
          className="max-h-[90dvh] overflow-auto"
        >
          <DialogTitle>
            {verb} {scope}?
          </DialogTitle>
          <DialogDescription>
            {consequence} {!analytics && "You could not reactivate these device identities. "}
            {safe} This preview changes no data.
          </DialogDescription>
          <ul className="list-inside list-disc">
            {rows.map((row) => (
              <li key={row.id}>{row.identifier}</li>
            ))}
          </ul>
          <DialogFooter>
            <DialogClose ref={cancel} render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <DialogClose
              render={<Button variant="destructive" />}
              onClick={() => setMessage("Preview complete. Nothing changed.")}
            >
              {verb} exact selection
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BulkActionBar>
  );
}

function lastVerdict(row: ListRow) {
  if (row.status === "warn") return row.id === "2" ? "Compliant" : "Not evaluated";
  return row.statusLabel ?? "Not evaluated";
}

function RecordView({ row }: { row: ListRow }) {
  const last = row.facts?.seen?.value;
  const os = row.facts?.os?.value;
  const evidence = [
    { label: "Platform", value: `macOS ${os}` },
    { label: "Management", value: "BrewMDM agent" },
    { label: "Authority", value: "Active" },
    { label: "Last verdict", value: lastVerdict(row) },
  ];
  return (
    <Tabs defaultValue="Overview">
      <DetailPage
        header={
          <div className="flex items-center justify-between gap-4">
            <div className="grid gap-3">
              <span className="flex items-center gap-2 font-semibold">
                <LaptopIcon weight="duotone" size={18} aria-hidden />
                Device record
              </span>
              <h1 className="text-[clamp(1.625rem,5cqw,3.375rem)] leading-none font-bold tracking-tight">
                {row.identifier}
              </h1>
              <div className="flex flex-wrap items-center gap-3">
                <StatusWord
                  status={row.status}
                  label={row.statusLabel}
                  warning={row.warning}
                  className="rounded-sm bg-canvas"
                />
                <span>macOS {os}</span>
                <span>Seen {last}</span>
              </div>
              <a
                href="#devices"
                className={buttonVariants({ className: "w-fit focus-visible:outline-on-nav" })}
              >
                <ArrowLeftIcon weight="bold" aria-hidden />
                Back to list
              </a>
            </div>
            <svg
              viewBox="0 0 360 168"
              aria-hidden
              className="mr-4 hidden w-2/5 max-w-96 text-nav-selected @2xl/record:block"
            >
              <g transform="rotate(-16 180 84)" fill="none" stroke="currentColor">
                <ellipse cx="180" cy="84" rx="175" ry="46" strokeWidth="2" />
                <ellipse cx="180" cy="84" rx="161" ry="56" opacity=".5" />
                <circle cx="329" cy="60" r="7" fill="var(--color-bg-action)" />
              </g>
              <g transform="rotate(5 180 84)">
                <rect
                  x="94"
                  y="12"
                  width="172"
                  height="108"
                  rx="8"
                  fill="var(--color-bg-nav)"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <rect x="100" y="18" width="160" height="96" rx="5" fill="var(--color-bg-action)" />
                <circle cx="161" cy="68" r="32" fill="var(--color-fg-on-nav)" />
                <path d="M100 82Q162 61 260 99V114H100Z" fill="currentColor" />
                <path d="M100 105Q201 38 260 62V114H100Z" fill="var(--color-bg-nav)" opacity=".6" />
                <path d="M94 120H266L240 153H52Z" fill="currentColor" />
                <path d="M105 125H250L236 140H83Z" fill="var(--color-bg-nav)" />
              </g>
              <path
                d="M13 128C-6 177 237 123 337 42"
                fill="none"
                stroke="var(--color-fg-on-nav)"
                strokeWidth="4"
              />
              <circle cx="71" cy="143" r="11" fill="var(--color-bg-action)" />
            </svg>
          </div>
        }
        tabs={
          <TabsList variant="line">
            {["Overview", "Inventory", "Activity"].map((label) => (
              <TabsTrigger key={label} value={label}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        }
        aside={
          <>
            <h2 className="mb-3 text-2xl font-bold">Device facts</h2>
            <dl className="divide-y divide-border">
              {evidence.map((fact) => (
                <div key={fact.label} className="flex flex-wrap justify-between gap-2 py-2">
                  <dt className="text-ink-muted">{fact.label}</dt>
                  <dd className="font-semibold">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </>
        }
      >
        <TabsContent value="Overview">
          <h2 className="mb-3 text-2xl font-bold">
            {row.status === "fail" || row.status === "warn" ? "Needs attention" : "Compliance"}
          </h2>
          <p className="flex flex-wrap items-center gap-3 border-b border-border pb-3 text-md">
            <StatusWord status={row.status} label={row.statusLabel} warning={row.warning} />
            {row.owner}
          </p>
          <h2 className="mt-4 mb-2 text-2xl font-bold">Device timeline</h2>
          <p className="flex justify-between border-b border-border py-3 text-md">
            Last agent check-in <span>{last}</span>
          </p>
        </TabsContent>
        <TabsContent value="Inventory">
          <FactStrip
            facts={[
              { label: "System", value: `macOS ${os}` },
              { label: "Last report", value: last ?? "Unknown" },
            ]}
          />
        </TabsContent>
        <TabsContent value="Activity">
          <h2 className="mb-3 text-2xl font-bold">Agent activity</h2>Device reported to BrewMDM{" "}
          {last}.
        </TabsContent>
      </DetailPage>
    </Tabs>
  );
}

function Preferences({ analytics }: { analytics: boolean }) {
  const [notice, setNotice] = React.useState("");
  return (
    <SettingsPage
      aria-label="Notification settings"
      description={
        analytics
          ? "Choose when to receive a summary of unrecognised sources."
          : "Choose when to receive a summary of devices that need review."
      }
      onChange={() => setNotice("")}
      onSubmit={(event) => {
        event.preventDefault();
        const frequency = new FormData(event.currentTarget).get("frequency");
        setNotice(`Preview saved for ${frequency}. This lasts until you leave the page.`);
      }}
      actions={
        <>
          <Button type="submit">Save settings</Button>
          <span role="status" className="text-ink-muted">
            {notice}
          </span>
        </>
      }
    >
      <label className="grid gap-2 font-semibold">
        Summary frequency
        <NativeSelect name="frequency" defaultValue="each week">
          <option value="each day">Daily</option>
          <option value="each week">Weekly</option>
          <option value="each month">Monthly</option>
        </NativeSelect>
      </label>
    </SettingsPage>
  );
}

function Report() {
  const id = React.useId();
  return (
    <DetailPage
      header={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[repeating-radial-gradient(circle_at_80%_150%,transparent_0_43px,currentColor_44px_45px)] text-nav-selected/15"
          />
          <p className="font-medium">
            Aligned pass rate
            <span className="mt-1 block text-[clamp(2.5rem,7cqw,4.75rem)] leading-none font-bold tracking-tight">
              32.81<span className="text-action">%</span>
            </span>
          </p>
          <span className="rounded-md bg-nav p-2">13 Nov - 12 Dec 2026</span>
        </div>
      }
    >
      <div className="flex justify-between gap-2 border-b border-border pb-3 font-semibold text-ink-muted">
        <h2>3 sending sources</h2>
        <span>256 messages</span>
      </div>
      <figure className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-2 border-b border-border py-3 @2xl/record:gap-12">
        <dl className="flex flex-col justify-between py-3">
          {sources.map((source) => (
            <div key={source.id}>
              <dt>{source.identifier}</dt>
              <dd className="text-2xl font-bold tabular-nums">
                {source.owner}
                <span className="block text-sm font-medium text-ink-muted">
                  {source.facts?.aligned?.value} aligned
                </span>
              </dd>
            </div>
          ))}
        </dl>
        {/* One unit of ribbon thickness per message, with 40 units between sources. */}
        <svg
          aria-hidden
          viewBox="0 0 560 336"
          preserveAspectRatio="none"
          className="h-60 w-full @2xl/record:h-80"
        >
          <defs>
            <linearGradient id={id}>
              <stop stopColor="var(--color-bg-accent)" />
              <stop offset=".53" stopColor="var(--color-bg-nav-selected)" />
              <stop offset="1" stopColor="var(--color-bg-accent)" />
            </linearGradient>
          </defs>
          <path d="M0 0C260 0 300 164 560 164V264C300 264 260 100 0 100Z" fill={`url(#${id})`} />
          <path
            d="M0 140C260 140 300 264 560 264V324C300 324 260 200 0 200Z"
            fill="var(--color-bg-nav-selected)"
          />
          <path
            d="M0 240C260 240 300 0 560 0V84C300 84 260 324 0 324H560V336H0Z"
            fill="var(--color-bg-action)"
          />
        </svg>
        <dl className="flex flex-col justify-between py-3 text-right">
          <div>
            <dt>Aligned</dt>
            <dd className="text-2xl font-bold tabular-nums">84</dd>
          </div>
          <div>
            <dt>Not aligned</dt>
            <dd className="text-2xl font-bold tabular-nums">172</dd>
          </div>
        </dl>
      </figure>
      <p className="mt-3 text-ink-muted">
        4 reporting days in the last 30 days across 5 monitored domains.
      </p>
      <a href="#sources" className="mt-4 inline-flex font-semibold text-primary underline">
        Inspect sending sources
      </a>
    </DetailPage>
  );
}

type View =
  "devices" | "device-0" | "settings" | "overview" | "sources" | "empty" | "loading" | "error";

export function Workbench({
  start = "devices",
  selection = false,
  analytics = false,
}: {
  start?: View;
  selection?: boolean;
  analytics?: boolean;
}) {
  const [view, setView] = React.useState<string>(start);
  const [selected, select] = React.useState(new Set(selection ? ["0", "2"] : []));
  const collection = analytics ? "Sources" : "Devices";
  const records = analytics ? sources : devices;
  const all = `All ${collection.toLowerCase()}`;
  const [filter, setFilter] = React.useState<ListFilter>({
    segment: all,
    query: start === "empty" ? "No match" : "",
  });
  const record = devices.find((row) => row.href === `#${view}`);
  const listing = view !== "overview" && view !== "settings" && !record;
  const segments = analytics
    ? [all, "For review"]
    : [all, "For review", "Non-compliant", "Stale check-in"];
  const targets = records.filter((row) => selected.has(row.id));
  const nav = [
    ...(analytics
      ? [
          {
            label: "Overview",
            href: "#overview",
            active: view === "overview",
            icon: <ChartLineUpIcon size={20} weight="duotone" />,
          },
        ]
      : []),
    {
      label: collection,
      href: analytics ? "#sources" : "#devices",
      active: listing || !!record,
      icon: analytics ? (
        <EnvelopeSimpleIcon size={20} weight="duotone" />
      ) : (
        <DevicesIcon size={20} weight="duotone" />
      ),
    },
    {
      label: "Settings",
      href: "#settings",
      active: view === "settings",
      icon: <GearIcon size={20} weight="duotone" />,
    },
  ];
  const savedViews = segments.slice(1).map((label) => ({
    label,
    href: `#view-${label}`,
    count: records.filter((row) => matches(row, label)).length,
    icon:
      label === "For review" ? (
        <BellIcon size={18} weight="duotone" />
      ) : label === "Stale check-in" ? (
        <ClockIcon size={18} weight="duotone" />
      ) : (
        <WarningOctagonIcon size={18} weight="duotone" />
      ),
  }));
  function matches(row: ListRow, segment: string) {
    return segment === "For review"
      ? row.status === "warn" || row.status === "fail"
      : row.statusLabel === segment;
  }
  function go(href: string) {
    if (href.startsWith("#view-")) {
      setFilter({ query: "", segment: href.slice(6) });
      setView(analytics ? "sources" : "devices");
    } else {
      setView(href.slice(1));
    }
  }
  const names = [
    ...nav,
    ...savedViews,
    ...(analytics
      ? []
      : devices.map((row) => ({ label: row.identifier, href: `#device-${row.id}` }))),
  ];
  const unavailable = view === "error" || view === "loading";
  const title = record
    ? undefined
    : view === "overview"
      ? "Overview"
      : view === "settings"
        ? "Settings"
        : collection;
  const results = records.filter(
    (row) =>
      (filter.segment === all || matches(row, filter.segment)) &&
      [
        row.identifier,
        row.owner,
        row.statusLabel,
        ...Object.values(row.facts ?? {}).map((fact) => fact.value),
      ].some((value) => value?.toLowerCase().includes(filter.query.trim().toLowerCase())),
  );
  const csv = [
    "Device,Status,Last verdict,Last seen",
    ...results.map((row) =>
      [row.identifier, row.statusLabel, lastVerdict(row), row.facts?.seen?.value].join(","),
    ),
  ].join("\n");
  return (
    <AppShell
      productName={analytics ? "TrustHeader" : "BrewMDM"}
      mark={
        <img
          src={analytics ? "./brand/trustheader/mark-dark.svg" : "./brand/brewmdm/mark-dark.svg"}
          alt=""
          width="34"
          height="34"
        />
      }
      onClick={(event) => {
        const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
        const href = link?.getAttribute("href");
        if (href) {
          event.preventDefault();
          go(href);
        }
      }}
      title={title}
      nav={nav}
      savedViews={savedViews}
      search={<Search destinations={names} go={go} />}
      context={
        record
          ? `${collection} / ${record.identifier}`
          : listing
            ? filter.segment
            : analytics
              ? "Monitoring"
              : "Organisation"
      }
      syncStatus={analytics ? "4 reporting days" : "Last sync 41 seconds ago"}
      actions={
        listing &&
        !analytics &&
        results.length > 0 &&
        !unavailable && (
          <a
            className={buttonVariants()}
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`}
            download="devices.csv"
          >
            <DownloadSimpleIcon weight="duotone" aria-hidden />
            Export CSV
          </a>
        )
      }
      bulkBar={
        listing &&
        targets.length > 0 && (
          <Selection
            key={targets.map((row) => row.id).join("-")}
            analytics={analytics}
            rows={targets}
            clear={() => select(new Set())}
          />
        )
      }
    >
      {record ? (
        <RecordView row={record} />
      ) : view === "overview" ? (
        <Report />
      ) : view === "settings" ? (
        <Preferences analytics={analytics} />
      ) : (
        <ListPage
          className={analytics ? undefined : "@max-lg/list:[&_tr>:nth-child(n+4)]:hidden"}
          stats={[]}
          rows={unavailable ? [] : records}
          identifierLabel={analytics ? "Source" : "Device"}
          ownerLabel={analytics ? "Messages" : "Detail"}
          selected={selected}
          onSelectedChange={select}
          searchPlaceholder={analytics ? "Find a source" : "Find a device"}
          segments={segments}
          filter={filter}
          onFilterChange={setFilter}
          matchesSegment={matches}
          factColumns={
            analytics
              ? [{ key: "aligned", label: "Aligned", align: "right" }]
              : [
                  { key: "os", label: "macOS" },
                  { key: "seen", label: "Last seen" },
                ]
          }
          empty={
            view === "loading" ? (
              <div role="status" className="grid gap-3 py-4">
                Loading devices
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
              </div>
            ) : (
              <HealthBanner
                status="fail"
                role="alert"
                actions={
                  <Button variant="outline" onClick={() => setView("devices")}>
                    Try again
                  </Button>
                }
              >
                The device list could not be loaded.
              </HealthBanner>
            )
          }
        />
      )}
    </AppShell>
  );
}

export const Console: Story = { render: () => <Workbench /> };
export const EverySlot: Story = { name: "Bulk selection", render: () => <Workbench selection /> };
export const Analytics: Story = { render: () => <Workbench analytics start="overview" /> };
export const Sources: Story = { render: () => <Workbench analytics start="sources" /> };
