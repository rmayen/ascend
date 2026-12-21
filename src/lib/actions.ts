"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";

// All mutations live here as server actions invoked from plain forms. Inputs
// are validated with zod; the HTML form attributes are only a convenience and
// this is the real boundary.

const id = z.string().min(1);
const name = z.string().trim().min(1).max(200);
const optionalDate = z
  .string()
  .optional()
  .transform((v) => (v ? new Date(v + "T12:00:00") : null))
  .refine((d) => d === null || !Number.isNaN(d.getTime()), {
    message: "Invalid date",
  });
const requiredDate = z
  .string()
  .min(1)
  .transform((v) => new Date(v + "T12:00:00"))
  .refine((d) => !Number.isNaN(d.getTime()), { message: "Invalid date" });
const nonNegative = z.coerce.number().min(0);
const optionalScore = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v.trim() === "" ? null : Number(v)))
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0), {
    message: "Score must be a non-negative number",
  });

function fields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

function parse<T extends z.ZodTypeAny>(schema: T, formData: FormData): z.infer<T> {
  const result = schema.safeParse(fields(formData));
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(`${first.path.join(".")}: ${first.message}`);
  }
  return result.data;
}

// Forms that show inline errors use actions with this result type via
// useActionState; null means no error so far. On failure the submitted
// values ride along so the form can restore them (React resets uncontrolled
// fields after an action completes).
export type ActionState = {
  error: string;
  values?: Record<string, string>;
} | null;

function firstIssue(error: z.ZodError): string {
  const first = error.issues[0];
  const path = first.path.join(".");
  return path ? `${path}: ${first.message}` : first.message;
}

// ---------------------------------------------------------------------------
// Semesters

const semesterSchema = z.object({
  name,
  startDate: requiredDate,
  endDate: requiredDate,
});

export async function createSemester(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const values = fields(formData);
  const result = semesterSchema.safeParse(values);
  if (!result.success) return { error: firstIssue(result.error), values };
  const data = result.data;
  if (data.endDate < data.startDate) {
    return { error: "End date is before start date", values };
  }
  const semester = await prisma.semester.create({ data });
  revalidatePath("/", "layout");
  redirect(`/semesters/${semester.id}`);
}

export async function updateSemester(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const values = fields(formData);
  const result = semesterSchema.extend({ id }).safeParse(values);
  if (!result.success) return { error: firstIssue(result.error), values };
  const data = result.data;
  if (data.endDate < data.startDate) {
    return { error: "End date is before start date", values };
  }
  await prisma.semester.update({
    where: { id: data.id },
    data: { name: data.name, startDate: data.startDate, endDate: data.endDate },
  });
  revalidatePath("/", "layout");
  return null;
}

export async function deleteSemester(formData: FormData) {
  const data = parse(z.object({ id }), formData);
  await prisma.semester.delete({ where: { id: data.id } });
  revalidatePath("/", "layout");
  redirect("/semesters");
}

// ---------------------------------------------------------------------------
// Courses

const courseSchema = z.object({
  semesterId: id,
  code: name,
  name,
  credits: z.coerce.number().min(0).max(30),
  gradingScaleId: z.string().optional().transform((v) => (v ? v : null)),
  rounding: z.enum(["NONE", "HALF_UP_WHOLE", "HALF_UP_TENTH"]),
  missingPolicy: z.enum(["EXCLUDED", "ZERO"]),
  countsTowardGpa: z
    .string()
    .optional()
    .transform((v) => v === "on" || v === "true"),
  finalLetter: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim().toUpperCase() : null)),
  requirementId: z.string().optional().transform((v) => (v ? v : null)),
});

export async function createCourse(formData: FormData) {
  const data = parse(courseSchema, formData);
  const course = await prisma.course.create({ data });
  revalidatePath("/", "layout");
  redirect(`/courses/${course.id}`);
}

export async function updateCourse(formData: FormData) {
  const data = parse(courseSchema.extend({ id }), formData);
  const { id: courseId, ...rest } = data;
  await prisma.course.update({ where: { id: courseId }, data: rest });
  revalidatePath("/", "layout");
}

export async function deleteCourse(formData: FormData) {
  const data = parse(z.object({ id, semesterId: id }), formData);
  await prisma.course.delete({ where: { id: data.id } });
  revalidatePath("/", "layout");
  redirect(`/semesters/${data.semesterId}`);
}

// ---------------------------------------------------------------------------
// Categories

const categorySchema = z.object({
  courseId: id,
  name,
  weight: z.coerce.number().min(0).max(1000),
  dropLowest: z.coerce.number().int().min(0).max(100),
  isFinalExam: z
    .string()
    .optional()
    .transform((v) => v === "on" || v === "true"),
});

export async function createCategory(formData: FormData) {
  const data = parse(categorySchema, formData);
  await prisma.category.create({ data });
  revalidatePath(`/courses/${data.courseId}`);
}

export async function updateCategory(formData: FormData) {
  const data = parse(categorySchema.extend({ id }), formData);
  const { id: categoryId, courseId, ...rest } = data;
  await prisma.category.update({ where: { id: categoryId }, data: rest });
  revalidatePath(`/courses/${courseId}`);
}

export async function deleteCategory(formData: FormData) {
  const data = parse(z.object({ id, courseId: id }), formData);
  await prisma.category.delete({ where: { id: data.id } });
  revalidatePath(`/courses/${data.courseId}`);
}

// ---------------------------------------------------------------------------
// Assignments

const assignmentSchema = z.object({
  categoryId: id,
  courseId: id,
  name,
  dueDate: optionalDate,
  pointsEarned: optionalScore,
  pointsPossible: nonNegative,
  isExtraCredit: z
    .string()
    .optional()
    .transform((v) => v === "on" || v === "true"),
  isExcused: z
    .string()
    .optional()
    .transform((v) => v === "on" || v === "true"),
});

function validateAssignment(data: z.infer<typeof assignmentSchema>) {
  // Regular assignments need a positive denominator; extra credit does not,
  // because its possible points never enter the denominator.
  if (!data.isExtraCredit && data.pointsPossible <= 0) {
    throw new Error("Points possible must be positive for regular assignments");
  }
}

export async function createAssignment(formData: FormData) {
  const data = parse(assignmentSchema, formData);
  validateAssignment(data);
  const { courseId, ...rest } = data;
  await prisma.assignment.create({ data: rest });
  revalidatePath(`/courses/${courseId}`);
}

export async function updateAssignment(formData: FormData) {
  const data = parse(assignmentSchema.extend({ id }), formData);
  validateAssignment(data);
  const { id: assignmentId, courseId, ...rest } = data;
  await prisma.assignment.update({ where: { id: assignmentId }, data: rest });
  revalidatePath(`/courses/${courseId}`);
}

export async function deleteAssignment(formData: FormData) {
  const data = parse(z.object({ id, courseId: id }), formData);
  await prisma.assignment.delete({ where: { id: data.id } });
  revalidatePath(`/courses/${data.courseId}`);
}

// ---------------------------------------------------------------------------
// Grading scales

const scaleEntryRow = z.object({
  letter: z.string().trim().min(1).max(5),
  minPercent: z.number().min(0).max(200),
  gpaPoints: z.number().min(0).max(20),
});

const scaleSchema = z.object({
  name,
  // The form serializes entries as JSON in a hidden field.
  entries: z
    .string()
    .transform((v, ctx) => {
      try {
        return JSON.parse(v) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "Invalid entries" });
        return z.NEVER;
      }
    })
    .pipe(
      z
        .array(scaleEntryRow)
        .min(1)
        .refine((entries) => entries.some((e) => e.minPercent === 0), {
          message: "A scale needs a floor row with minimum percent 0",
        })
        .refine(
          (entries) =>
            new Set(entries.map((e) => e.letter.toUpperCase())).size ===
            entries.length,
          { message: "Each letter can appear only once" }
        )
    ),
});

function isUniqueViolation(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "code" in e &&
    (e as { code?: string }).code === "P2002"
  );
}

export async function createScale(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const values = fields(formData);
  const result = scaleSchema.safeParse(values);
  if (!result.success) return { error: firstIssue(result.error), values };
  const data = result.data;
  try {
    await prisma.gradingScale.create({
      data: { name: data.name, entries: { create: data.entries } },
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      return { error: "Each letter can appear only once", values };
    }
    throw e;
  }
  revalidatePath("/scales");
  return null;
}

export async function updateScale(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const values = fields(formData);
  const result = scaleSchema.extend({ id }).safeParse(values);
  if (!result.success) return { error: firstIssue(result.error), values };
  const data = result.data;
  try {
    await prisma.$transaction([
      prisma.gradingScaleEntry.deleteMany({ where: { scaleId: data.id } }),
      prisma.gradingScale.update({
        where: { id: data.id },
        data: { name: data.name, entries: { create: data.entries } },
      }),
    ]);
  } catch (e) {
    if (isUniqueViolation(e)) {
      return { error: "Each letter can appear only once", values };
    }
    throw e;
  }
  revalidatePath("/", "layout");
  return null;
}

export async function deleteScale(formData: FormData) {
  const data = parse(z.object({ id }), formData);
  await prisma.gradingScale.delete({ where: { id: data.id } });
  revalidatePath("/", "layout");
}

export async function setDefaultScale(formData: FormData) {
  const data = parse(z.object({ id }), formData);
  await prisma.$transaction([
    prisma.gradingScale.updateMany({ data: { isDefault: false } }),
    prisma.gradingScale.update({
      where: { id: data.id },
      data: { isDefault: true },
    }),
  ]);
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Transfer credits

const transferSchema = z.object({
  institution: name,
  courseCode: name,
  title: name,
  credits: z.coerce.number().min(0).max(100),
  equivalentTo: z.string().optional().transform((v) => (v && v.trim() ? v.trim() : null)),
  countsTowardGpa: z
    .string()
    .optional()
    .transform((v) => v === "on" || v === "true"),
  gpaPoints: optionalScore,
  requirementId: z.string().optional().transform((v) => (v ? v : null)),
});

export async function createTransferCredit(formData: FormData) {
  const data = parse(transferSchema, formData);
  await prisma.transferCredit.create({ data });
  revalidatePath("/", "layout");
}

export async function updateTransferCredit(formData: FormData) {
  const data = parse(transferSchema.extend({ id }), formData);
  const { id: transferId, ...rest } = data;
  await prisma.transferCredit.update({ where: { id: transferId }, data: rest });
  revalidatePath("/", "layout");
}

export async function deleteTransferCredit(formData: FormData) {
  const data = parse(z.object({ id }), formData);
  await prisma.transferCredit.delete({ where: { id: data.id } });
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Degree requirements

const requirementSchema = z.object({
  name,
  description: z.string().optional().transform((v) => (v && v.trim() ? v.trim() : null)),
  requiredCredits: z.coerce.number().min(0).max(300),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

export async function createRequirement(formData: FormData) {
  const data = parse(requirementSchema, formData);
  await prisma.degreeRequirement.create({ data });
  revalidatePath("/", "layout");
}

export async function updateRequirement(formData: FormData) {
  const data = parse(requirementSchema.extend({ id }), formData);
  const { id: requirementId, ...rest } = data;
  await prisma.degreeRequirement.update({ where: { id: requirementId }, data: rest });
  revalidatePath("/", "layout");
}

export async function deleteRequirement(formData: FormData) {
  const data = parse(z.object({ id }), formData);
  await prisma.degreeRequirement.delete({ where: { id: data.id } });
  revalidatePath("/", "layout");
}
