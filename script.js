const subjectForm = document.querySelector("#subjectForm");
const subjectName = document.querySelector("#subjectName");
const attendedInput = document.querySelector("#attended");
const totalInput = document.querySelector("#total");
const targetInput = document.querySelector("#target");
const formError = document.querySelector("#formError");
const subjectList = document.querySelector("#subjectList");
const emptyState = document.querySelector("#emptyState");
const overallPercent = document.querySelector("#overallPercent");
const subjectCount = document.querySelector("#subjectCount");
const riskCount = document.querySelector("#riskCount");
const resetButton = document.querySelector("#resetButton");

const STORAGE_KEY = "attendwise-subjects";

const sampleSubjects = [
  { id: crypto.randomUUID(), name: "Database Management System", attended: 28, total: 36, target: 75 },
  { id: crypto.randomUUID(), name: "Operating System", attended: 24, total: 34, target: 75 },
  { id: crypto.randomUUID(), name: "Computer Networks", attended: 30, total: 36, target: 75 },
  { id: crypto.randomUUID(), name: "Mathematics", attended: 26, total: 38, target: 75 }
];

function loadSubjects() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(sampleSubjects);
  } catch {
    return structuredClone(sampleSubjects);
  }
}

let subjects = loadSubjects();

function saveSubjects() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
}

function attendancePercent(subject) {
  return subject.total === 0 ? 0 : (subject.attended / subject.total) * 100;
}

// Classes that must be attended in a row to reach the target.
function classesNeeded(subject) {
  const target = subject.target / 100;
  if (attendancePercent(subject) >= subject.target) return 0;
  return Math.max(0, Math.ceil((target * subject.total - subject.attended) / (1 - target)));
}

// Classes that can be missed while staying at or above the target.
function classesCanMiss(subject) {
  const target = subject.target / 100;
  if (attendancePercent(subject) < subject.target) return 0;
  return Math.max(0, Math.floor(subject.attended / target - subject.total));
}

function adviceFor(subject) {
  const percent = attendancePercent(subject);
  if (percent >= subject.target) {
    const canMiss = classesCanMiss(subject);
    if (canMiss === 0) {
      return `You are at your ${subject.target}% target. Attend the next class to stay safe.`;
    }
    return `You are safe. You can miss ${canMiss} more ${canMiss === 1 ? "class" : "classes"} and still stay at or above ${subject.target}%.`;
  }
  const needed = classesNeeded(subject);
  return `You are below your ${subject.target}% target. Attend the next ${needed} ${needed === 1 ? "class" : "classes"} in a row to recover.`;
}

function render() {
  subjectList.innerHTML = "";

  subjects.forEach((subject) => {
    const percent = attendancePercent(subject);
    const isSafe = percent >= subject.target;

    const card = document.createElement("article");
    card.className = "subject-card";

    const top = document.createElement("div");
    top.className = "card-top";

    const headingWrap = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = subject.name;
    const classes = document.createElement("p");
    classes.className = "classes";
    classes.textContent = `${subject.attended} of ${subject.total} classes attended · Target ${subject.target}%`;
    headingWrap.append(heading, classes);

    const status = document.createElement("span");
    status.className = `status ${isSafe ? "safe" : "risk"}`;
    status.textContent = isSafe ? "Safe" : "At risk";

    top.append(headingWrap, status);

    const percentEl = document.createElement("p");
    percentEl.className = "percent";
    percentEl.textContent = `${percent.toFixed(1)}%`;

    const progress = document.createElement("div");
    progress.className = "progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", `${subject.name} attendance`);
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", "100");
    progress.setAttribute("aria-valuenow", String(Math.round(percent)));

    const bar = document.createElement("div");
    bar.className = `progress-bar${isSafe ? "" : " risk"}`;
    bar.style.width = `${Math.min(100, percent)}%`;
    progress.append(bar);

    const advice = document.createElement("p");
    advice.className = "advice";
    advice.textContent = adviceFor(subject);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const presentButton = document.createElement("button");
    presentButton.type = "button";
    presentButton.className = "small present";
    presentButton.textContent = "Present";
    presentButton.setAttribute("aria-label", `Mark present in ${subject.name}`);
    presentButton.addEventListener("click", () => {
      subject.attended += 1;
      subject.total += 1;
      saveSubjects();
      render();
    });

    const absentButton = document.createElement("button");
    absentButton.type = "button";
    absentButton.className = "small absent";
    absentButton.textContent = "Absent";
    absentButton.setAttribute("aria-label", `Mark absent in ${subject.name}`);
    absentButton.addEventListener("click", () => {
      subject.total += 1;
      saveSubjects();
      render();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${subject.name}`);
    deleteButton.addEventListener("click", () => {
      subjects = subjects.filter((entry) => entry.id !== subject.id);
      saveSubjects();
      render();
    });

    actions.append(presentButton, absentButton, deleteButton);
    card.append(top, percentEl, progress, advice, actions);
    subjectList.append(card);
  });

  const totalAttended = subjects.reduce((sum, subject) => sum + subject.attended, 0);
  const totalClasses = subjects.reduce((sum, subject) => sum + subject.total, 0);
  const overall = totalClasses === 0 ? 0 : (totalAttended / totalClasses) * 100;

  overallPercent.textContent = `${overall.toFixed(1)}%`;
  subjectCount.textContent = String(subjects.length);
  riskCount.textContent = String(
    subjects.filter((subject) => attendancePercent(subject) < subject.target).length
  );
  emptyState.hidden = subjects.length !== 0;
}

subjectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  formError.hidden = true;

  const name = subjectName.value.trim();
  const attended = Number(attendedInput.value);
  const total = Number(totalInput.value);
  const target = Number(targetInput.value);

  if (!name) {
    formError.textContent = "Please enter a subject name.";
    formError.hidden = false;
    return;
  }
  if (!Number.isInteger(attended) || !Number.isInteger(total) || attended < 0 || total < 1) {
    formError.textContent = "Classes attended and total classes must be whole numbers, and total classes must be at least 1.";
    formError.hidden = false;
    return;
  }
  if (attended > total) {
    formError.textContent = "Classes attended cannot be more than total classes held.";
    formError.hidden = false;
    return;
  }
  if (target < 50 || target > 95) {
    formError.textContent = "Target attendance must be between 50% and 95%.";
    formError.hidden = false;
    return;
  }

  subjects.unshift({ id: crypto.randomUUID(), name, attended, total, target });
  saveSubjects();
  render();
  subjectForm.reset();
  targetInput.value = "75";
  subjectName.focus();
});

resetButton.addEventListener("click", () => {
  subjects = structuredClone(sampleSubjects);
  saveSubjects();
  render();
});

render();
