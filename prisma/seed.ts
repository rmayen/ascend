import { PrismaClient } from "@prisma/client";

// Demo data for a fictional transfer student at a fictional university.
// Every institution, course, and grade here is invented.

const prisma = new PrismaClient();

async function main() {
  // Wipe in dependency order so the seed is repeatable.
  await prisma.assignment.deleteMany();
  await prisma.category.deleteMany();
  await prisma.course.deleteMany();
  await prisma.semester.deleteMany();
  await prisma.transferCredit.deleteMany();
  await prisma.degreeRequirement.deleteMany();
  await prisma.gradingScaleEntry.deleteMany();
  await prisma.gradingScale.deleteMany();

  await prisma.gradingScale.create({
    data: {
      name: "Standard 10-point",
      isDefault: true,
      entries: {
        create: [
          { letter: "A", minPercent: 90, gpaPoints: 4.0 },
          { letter: "B", minPercent: 80, gpaPoints: 3.0 },
          { letter: "C", minPercent: 70, gpaPoints: 2.0 },
          { letter: "D", minPercent: 60, gpaPoints: 1.0 },
          { letter: "F", minPercent: 0, gpaPoints: 0.0 },
        ],
      },
    },
  });

  const plusMinus = await prisma.gradingScale.create({
    data: {
      name: "Plus/minus",
      entries: {
        create: [
          { letter: "A", minPercent: 93, gpaPoints: 4.0 },
          { letter: "A-", minPercent: 90, gpaPoints: 3.7 },
          { letter: "B+", minPercent: 87, gpaPoints: 3.3 },
          { letter: "B", minPercent: 83, gpaPoints: 3.0 },
          { letter: "B-", minPercent: 80, gpaPoints: 2.7 },
          { letter: "C+", minPercent: 77, gpaPoints: 2.3 },
          { letter: "C", minPercent: 73, gpaPoints: 2.0 },
          { letter: "C-", minPercent: 70, gpaPoints: 1.7 },
          { letter: "D", minPercent: 60, gpaPoints: 1.0 },
          { letter: "F", minPercent: 0, gpaPoints: 0.0 },
        ],
      },
    },
  });

  const req = async (name: string, requiredCredits: number, sortOrder: number, description?: string) =>
    prisma.degreeRequirement.create({
      data: { name, requiredCredits, sortOrder, description },
    });

  const csCore = await req("CS core", 45, 0, "Required computer science sequence");
  const math = await req("Mathematics", 18, 1);
  const science = await req("Science sequence", 12, 2);
  const genEd = await req("General education", 33, 3);
  const electives = await req("Upper-level electives", 12, 4, "300-level or above");

  // Transfer credits from a fictional community college.
  const cc = "Harborview Community College";
  await prisma.transferCredit.createMany({
    data: [
      { institution: cc, courseCode: "CS 101", title: "Introduction to Programming", credits: 4, equivalentTo: "CS 110", requirementId: csCore.id },
      { institution: cc, courseCode: "MATH 141", title: "Calculus I", credits: 4, equivalentTo: "MATH 151", requirementId: math.id },
      { institution: cc, courseCode: "MATH 142", title: "Calculus II", credits: 4, equivalentTo: "MATH 152", requirementId: math.id },
      { institution: cc, courseCode: "ENGL 101", title: "Composition", credits: 3, requirementId: genEd.id },
      { institution: cc, courseCode: "HIST 110", title: "World History", credits: 3, requirementId: genEd.id },
      { institution: cc, courseCode: "PSYC 100", title: "Introduction to Psychology", credits: 3, requirementId: genEd.id },
      { institution: cc, courseCode: "BIOL 120", title: "General Biology I", credits: 4, requirementId: science.id },
    ],
  });

  // --- Fall 2025: first semester after transferring, completed.
  const fall25 = await prisma.semester.create({
    data: {
      name: "Fall 2025",
      startDate: new Date("2025-08-27T12:00:00"),
      endDate: new Date("2025-12-19T12:00:00"),
    },
  });

  await prisma.course.createMany({
    data: [
      { semesterId: fall25.id, code: "CS 210", name: "Data Structures", credits: 4, finalLetter: "A", requirementId: csCore.id },
      { semesterId: fall25.id, code: "CS 220", name: "Computer Organization", credits: 3, finalLetter: "B+", gradingScaleId: plusMinus.id, requirementId: csCore.id },
      { semesterId: fall25.id, code: "MATH 221", name: "Linear Algebra", credits: 3, finalLetter: "B", requirementId: math.id },
      { semesterId: fall25.id, code: "PHYS 161", name: "Physics I", credits: 4, finalLetter: "B", requirementId: science.id },
      { semesterId: fall25.id, code: "PHIL 150", name: "Ethics", credits: 3, finalLetter: "A", requirementId: genEd.id },
    ],
  });

  // --- Spring 2026: completed.
  const spring26 = await prisma.semester.create({
    data: {
      name: "Spring 2026",
      startDate: new Date("2026-01-26T12:00:00"),
      endDate: new Date("2026-05-20T12:00:00"),
    },
  });

  await prisma.course.createMany({
    data: [
      { semesterId: spring26.id, code: "CS 310", name: "Algorithms", credits: 3, finalLetter: "B+", gradingScaleId: plusMinus.id, requirementId: csCore.id },
      { semesterId: spring26.id, code: "CS 330", name: "Database Systems", credits: 3, finalLetter: "A", requirementId: csCore.id },
      { semesterId: spring26.id, code: "MATH 230", name: "Discrete Mathematics", credits: 3, finalLetter: "A-", gradingScaleId: plusMinus.id, requirementId: math.id },
      { semesterId: spring26.id, code: "COMM 201", name: "Public Speaking", credits: 1, finalLetter: "P", countsTowardGpa: false, requirementId: genEd.id },
      { semesterId: spring26.id, code: "ARTS 140", name: "Introduction to Design", credits: 3, finalLetter: "B", requirementId: genEd.id },
    ],
  });

  // --- Fall 2026: in progress (finals week), with full gradebooks.
  const fall26 = await prisma.semester.create({
    data: {
      name: "Fall 2026",
      startDate: new Date("2026-08-31T12:00:00"),
      endDate: new Date("2026-12-23T12:00:00"),
    },
  });

  // CS 410 Operating Systems: drop-lowest homework, ungraded final.
  const cs410 = await prisma.course.create({
    data: {
      semesterId: fall26.id,
      code: "CS 410",
      name: "Operating Systems",
      credits: 3,
      rounding: "HALF_UP_WHOLE",
      requirementId: csCore.id,
    },
  });
  const cs410hw = await prisma.category.create({
    data: { courseId: cs410.id, name: "Homework", weight: 25, dropLowest: 1 },
  });
  const cs410proj = await prisma.category.create({
    data: { courseId: cs410.id, name: "Projects", weight: 30 },
  });
  const cs410mid = await prisma.category.create({
    data: { courseId: cs410.id, name: "Midterm", weight: 20 },
  });
  const cs410final = await prisma.category.create({
    data: { courseId: cs410.id, name: "Final Exam", weight: 25, isFinalExam: true },
  });
  await prisma.assignment.createMany({
    data: [
      { categoryId: cs410hw.id, name: "HW 1: Processes", dueDate: new Date("2026-09-14T12:00:00"), pointsEarned: 19, pointsPossible: 20 },
      { categoryId: cs410hw.id, name: "HW 2: Scheduling", dueDate: new Date("2026-09-28T12:00:00"), pointsEarned: 14, pointsPossible: 20 },
      { categoryId: cs410hw.id, name: "HW 3: Synchronization", dueDate: new Date("2026-10-12T12:00:00"), pointsEarned: 18, pointsPossible: 20 },
      { categoryId: cs410hw.id, name: "HW 4: Memory", dueDate: new Date("2026-11-02T12:00:00"), pointsEarned: 20, pointsPossible: 20 },
      { categoryId: cs410hw.id, name: "HW 5: File systems", dueDate: new Date("2026-11-20T12:00:00"), pointsEarned: 17, pointsPossible: 20 },
      { categoryId: cs410proj.id, name: "Project 1: Shell", dueDate: new Date("2026-10-05T12:00:00"), pointsEarned: 92, pointsPossible: 100 },
      { categoryId: cs410proj.id, name: "Project 2: Thread library", dueDate: new Date("2026-11-16T12:00:00"), pointsEarned: 88, pointsPossible: 100 },
      { categoryId: cs410mid.id, name: "Midterm exam", dueDate: new Date("2026-10-21T12:00:00"), pointsEarned: 81, pointsPossible: 100 },
      { categoryId: cs410final.id, name: "Final exam", dueDate: new Date("2026-12-21T12:00:00"), pointsEarned: null, pointsPossible: 100 },
    ],
  });

  // CS 420 Software Engineering: extra credit and an excused quiz.
  const cs420 = await prisma.course.create({
    data: {
      semesterId: fall26.id,
      code: "CS 420",
      name: "Software Engineering",
      credits: 3,
      missingPolicy: "ZERO",
      requirementId: csCore.id,
    },
  });
  const cs420quiz = await prisma.category.create({
    data: { courseId: cs420.id, name: "Quizzes", weight: 20, dropLowest: 2 },
  });
  const cs420team = await prisma.category.create({
    data: { courseId: cs420.id, name: "Team project", weight: 50 },
  });
  const cs420final = await prisma.category.create({
    data: { courseId: cs420.id, name: "Final Exam", weight: 30, isFinalExam: true },
  });
  await prisma.assignment.createMany({
    data: [
      { categoryId: cs420quiz.id, name: "Quiz 1", dueDate: new Date("2026-09-11T12:00:00"), pointsEarned: 9, pointsPossible: 10 },
      { categoryId: cs420quiz.id, name: "Quiz 2", dueDate: new Date("2026-09-25T12:00:00"), pointsEarned: 7, pointsPossible: 10 },
      { categoryId: cs420quiz.id, name: "Quiz 3", dueDate: new Date("2026-10-09T12:00:00"), pointsEarned: null, pointsPossible: 10, isExcused: true },
      { categoryId: cs420quiz.id, name: "Quiz 4", dueDate: new Date("2026-10-23T12:00:00"), pointsEarned: 10, pointsPossible: 10 },
      { categoryId: cs420quiz.id, name: "Quiz 5", dueDate: new Date("2026-11-06T12:00:00"), pointsEarned: 6, pointsPossible: 10 },
      { categoryId: cs420quiz.id, name: "Review exercise (bonus)", dueDate: new Date("2026-11-13T12:00:00"), pointsEarned: 2, pointsPossible: 0, isExtraCredit: true },
      { categoryId: cs420team.id, name: "Milestone 1: Requirements", dueDate: new Date("2026-09-30T12:00:00"), pointsEarned: 47, pointsPossible: 50 },
      { categoryId: cs420team.id, name: "Milestone 2: Prototype", dueDate: new Date("2026-11-04T12:00:00"), pointsEarned: 44, pointsPossible: 50 },
      { categoryId: cs420team.id, name: "Final delivery", dueDate: new Date("2026-12-16T12:00:00"), pointsEarned: null, pointsPossible: 100 },
      { categoryId: cs420final.id, name: "Final exam", dueDate: new Date("2026-12-22T12:00:00"), pointsEarned: null, pointsPossible: 80 },
    ],
  });

  // CS 430 Artificial Intelligence: plus/minus scale.
  const cs430 = await prisma.course.create({
    data: {
      semesterId: fall26.id,
      code: "CS 430",
      name: "Artificial Intelligence",
      credits: 3,
      gradingScaleId: plusMinus.id,
      requirementId: electives.id,
    },
  });
  const cs430hw = await prisma.category.create({
    data: { courseId: cs430.id, name: "Problem sets", weight: 40 },
  });
  const cs430mid = await prisma.category.create({
    data: { courseId: cs430.id, name: "Midterm", weight: 25 },
  });
  const cs430final = await prisma.category.create({
    data: { courseId: cs430.id, name: "Final Exam", weight: 35, isFinalExam: true },
  });
  await prisma.assignment.createMany({
    data: [
      { categoryId: cs430hw.id, name: "PS 1: Search", dueDate: new Date("2026-09-18T12:00:00"), pointsEarned: 34, pointsPossible: 40 },
      { categoryId: cs430hw.id, name: "PS 2: Constraint satisfaction", dueDate: new Date("2026-10-09T12:00:00"), pointsEarned: 38, pointsPossible: 40 },
      { categoryId: cs430hw.id, name: "PS 3: Probabilistic reasoning", dueDate: new Date("2026-11-06T12:00:00"), pointsEarned: 36, pointsPossible: 40 },
      { categoryId: cs430hw.id, name: "PS 4: Learning", dueDate: new Date("2026-12-04T12:00:00"), pointsEarned: 33, pointsPossible: 40 },
      { categoryId: cs430mid.id, name: "Midterm exam", dueDate: new Date("2026-10-28T12:00:00"), pointsEarned: 84, pointsPossible: 100 },
      { categoryId: cs430final.id, name: "Final exam", dueDate: new Date("2026-12-21T12:00:00"), pointsEarned: null, pointsPossible: 100 },
    ],
  });

  // STAT 350: ungraded recent work, EXCLUDED policy.
  const stat350 = await prisma.course.create({
    data: {
      semesterId: fall26.id,
      code: "STAT 350",
      name: "Applied Statistics",
      credits: 4,
      rounding: "HALF_UP_TENTH",
      requirementId: math.id,
    },
  });
  const statLabs = await prisma.category.create({
    data: { courseId: stat350.id, name: "Labs", weight: 30, dropLowest: 1 },
  });
  const statExams = await prisma.category.create({
    data: { courseId: stat350.id, name: "Exams", weight: 45 },
  });
  const statFinal = await prisma.category.create({
    data: { courseId: stat350.id, name: "Final Exam", weight: 25, isFinalExam: true },
  });
  await prisma.assignment.createMany({
    data: [
      { categoryId: statLabs.id, name: "Lab 1", dueDate: new Date("2026-09-10T12:00:00"), pointsEarned: 25, pointsPossible: 25 },
      { categoryId: statLabs.id, name: "Lab 2", dueDate: new Date("2026-09-24T12:00:00"), pointsEarned: 21, pointsPossible: 25 },
      { categoryId: statLabs.id, name: "Lab 3", dueDate: new Date("2026-10-15T12:00:00"), pointsEarned: 23, pointsPossible: 25 },
      { categoryId: statLabs.id, name: "Lab 4", dueDate: new Date("2026-11-12T12:00:00"), pointsEarned: 24, pointsPossible: 25 },
      { categoryId: statLabs.id, name: "Lab 5", dueDate: new Date("2026-12-18T12:00:00"), pointsEarned: null, pointsPossible: 25 },
      { categoryId: statExams.id, name: "Exam 1", dueDate: new Date("2026-10-07T12:00:00"), pointsEarned: 88, pointsPossible: 100 },
      { categoryId: statExams.id, name: "Exam 2", dueDate: new Date("2026-11-18T12:00:00"), pointsEarned: 91, pointsPossible: 100 },
      { categoryId: statFinal.id, name: "Final exam", dueDate: new Date("2026-12-22T12:00:00"), pointsEarned: null, pointsPossible: 120 },
    ],
  });

  const counts = {
    semesters: await prisma.semester.count(),
    courses: await prisma.course.count(),
    assignments: await prisma.assignment.count(),
    transferCredits: await prisma.transferCredit.count(),
    requirements: await prisma.degreeRequirement.count(),
    scales: await prisma.gradingScale.count(),
  };
  console.log("Seeded:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
