import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { schoolNow } from "@/lib/attendance/server";
import { createEvent } from "../actions";
import { EventForm } from "../event-form";
import { getEventFormData } from "../form-data";

export default async function NewEventPage() {
  await requireRole("ADMIN");
  const { years, teacherOptions } = await getEventFormData();
  return (
    <>
      <BackLink href="/admin/kalender" label="Kalender" />
      <PageHeader title="Tambah Libur / Kegiatan" />
      <EventForm action={createEvent} years={years} teacherOptions={teacherOptions} today={schoolNow().date} />
    </>
  );
}
