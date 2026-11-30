import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { getClassNames, getTeacherOptions } from "@/lib/queries/master-data";
import { schoolNow } from "@/lib/attendance/server";
import { createEvent } from "../actions";
import { EventForm } from "../event-form";

export default async function NewEventPage() {
  await requireRole("ADMIN");
  const [classNames, teacherOptions] = await Promise.all([getClassNames(), getTeacherOptions()]);
  return (
    <>
      <BackLink href="/admin/kalender" label="Kalender" />
      <PageHeader title="Tambah Libur / Kegiatan" />
      <EventForm action={createEvent} classNames={classNames} teacherOptions={teacherOptions} today={schoolNow().date} />
    </>
  );
}
