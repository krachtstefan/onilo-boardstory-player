import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { formatTime } from "@/format-time";
import { t } from "@/i18n";
import { passageDuration } from "@/passage";
import { ArrowDownIcon, SearchIcon } from "lucide-react";
import { type ReactNode, type RefObject, useId, useState } from "react";
import { AssessmentBadge } from "./assessment-badge";
import { StudentAvatar } from "./student-avatar";
import {
  type Submission,
  type SubmissionFilters,
  assessmentLevels,
  filterSubmissions,
  noFilters,
  recordedOn,
  recordingTitle,
} from "./submissions";

/** The id of a row's "Öffnen" button, so focus can return to it after the dialog closes. */
export const openButtonId = (id: string) => `open-${id}`;

const statuses: { value: SubmissionFilters["status"]; label: string }[] = [
  { value: "all", label: t("recordings.all") },
  { value: "open", label: t("assessment.unassessed") },
  ...assessmentLevels,
];

/** Submissions, newest first, with search and filters. */
export function RecordingsTable({
  submissions,
  onOpen,
  searchRef,
}: {
  submissions: readonly Submission[];
  onOpen: (id: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  const [filters, setFilters] = useState(noFilters);
  const change = (changed: Partial<SubmissionFilters>) => setFilters({ ...filters, ...changed });
  const visible = filterSubmissions(submissions, filters);
  const unassessed = visible.filter(({ assessment }) => !assessment).length;
  const stories = [...new Map(submissions.map(({ story }) => [story.id, story.title]))].toSorted(
    ([, a], [, b]) => a.localeCompare(b, "de"),
  );

  return (
    <>
      <search
        aria-label={t("recordings.searchAndFilter")}
        className="mt-5 flex flex-wrap items-end gap-3"
      >
        <Field label={t("recordings.search")} className="w-70">
          {(id) => (
            <>
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-3 left-3 z-1 size-4 text-primary"
              />
              <Input
                ref={searchRef}
                id={id}
                type="search"
                placeholder={t("recordings.searchPlaceholder")}
                className="pl-9"
                value={filters.query}
                onValueChange={(query) => change({ query })}
              />
            </>
          )}
        </Field>
        <Field label={t("assessment.label")} className="w-44">
          {(id) => (
            <NativeSelect
              id={id}
              value={filters.status}
              onChange={(event) => {
                const status = statuses.find(({ value }) => value === event.target.value);
                if (status) change({ status: status.value });
              }}
            >
              {statuses.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label={t("recordings.story")} className="w-62">
          {(id) => (
            <NativeSelect
              id={id}
              value={filters.storyId}
              onChange={(event) => change({ storyId: event.target.value })}
            >
              <option value="">{t("recordings.all")}</option>
              {stories.map(([storyId, title]) => (
                <option key={storyId} value={storyId}>
                  {title}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <output className="ml-auto text-sm/10 whitespace-nowrap text-muted-foreground">
          {t("recordings.count", { count: visible.length, unassessed })}
        </output>
      </search>
      <div className="-mx-6 mt-4 overflow-auto px-6 lg:min-h-0 lg:flex-1">
        {visible.length > 0 ? (
          <table className="w-full border-separate border-spacing-0 text-left type-small whitespace-nowrap [&_:is(td,th)]:border-b [&_:is(td,th)]:border-divider [&_:is(td,th)]:px-1.5 [&_:is(td,th):first-child]:pl-1 [&_:is(td,th):last-child]:pr-1 [&_:is(td,th):last-child]:text-right">
            <caption className="sr-only">{t("recordings.caption")}</caption>
            <thead className="type-small-strong text-muted-foreground [&_th]:sticky [&_th]:top-0 [&_th]:z-1 [&_th]:h-10 [&_th]:border-input! [&_th]:bg-card">
              <tr>
                <th scope="col">{t("recordings.student")}</th>
                <th scope="col">{t("recordings.story")}</th>
                <th scope="col">{t("recordings.section")}</th>
                <th scope="col" className="text-right">
                  {t("recordings.duration")}
                </th>
                <th scope="col" className="pl-2.5!" aria-sort="descending">
                  {t("recordings.recordedOn")}
                  <ArrowDownIcon
                    aria-hidden="true"
                    className="ml-1 inline size-3.5 align-[-2px] text-primary"
                  />
                </th>
                <th scope="col">{t("assessment.label")}</th>
                <th scope="col">
                  <span className="sr-only">{t("recordings.action")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="[&_:is(td,th)]:h-13 [&_tr:last-child>*]:border-b-0">
              {visible.map((submission) => (
                <Row key={submission.id} submission={submission} onOpen={onOpen} />
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p>{submissions.length > 0 ? t("recordings.noMatch") : t("recordings.none")}</p>
            {submissions.length > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  setFilters(noFilters);
                  // This button goes away with the empty result.
                  searchRef.current?.focus();
                }}
              >
                {t("recordings.resetFilters")}
              </Button>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function Row({ submission, onOpen }: { submission: Submission; onOpen: (id: string) => void }) {
  const { id, student, avatar, story, passageLabel, passage, assessment } = submission;
  const { date, time } = recordedOn(submission);
  return (
    // The button's hit area covers the whole row.
    <tr className="group/row relative cursor-pointer hover:bg-row-hover">
      <th scope="row">
        <span className="flex items-center gap-2.5 text-[0.9375rem]/5.5">
          <StudentAvatar animal={avatar} />
          {student ? (
            <span className="font-extrabold">{student}</span>
          ) : (
            <span className="font-semibold text-muted-foreground">{t("recordings.noName")}</span>
          )}
        </span>
      </th>
      <td>{story.title}</td>
      <td className="tabular-nums">{passageLabel}</td>
      <td className="text-right tabular-nums">
        {t("time.duration", { time: formatTime(passageDuration(passage)) })}
      </td>
      <td className="pl-2.5! tabular-nums">
        {date}
        <span className="ml-2 text-muted-foreground">{time}</span>
      </td>
      <td>
        <AssessmentBadge level={assessment?.level} />
      </td>
      <td>
        <Button
          id={openButtonId(id)}
          variant="outline"
          size="sm"
          aria-haspopup="dialog"
          aria-label={t("recordings.openRecordingName", {
            recording: recordingTitle(submission),
            story: story.title,
            section: passageLabel,
            date,
          })}
          onClick={() => onOpen(id)}
          className="static text-primary group-hover/row:border-primary group-hover/row:bg-accent after:inset-0"
        >
          {t("recordings.openRecording")}
        </Button>
      </td>
    </tr>
  );
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block type-small-strong">
        {label}
      </label>
      <div className="relative">{children(id)}</div>
    </div>
  );
}
