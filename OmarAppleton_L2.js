// Dummy Data
let users = [
  {
    id: 1,
    username: "omar123",
    password: "pass123",
    role: "patient",
    name: "Omar Appleton",
    contact: "87153545",
    immunisations: [
      { vaccine: "COVID-19", date: "2022-06-15" },
      { vaccine: "Tetanus", date: "2024-03-10" },
    ],
  },
  {
    id: 2,
    username: "admin1",
    password: "admin123",
    role: "admin",
    name: "Mr Lim Khai Cher",
  },
  {
    id: 3,
    username: "doctor1",
    password: "doc123",
    role: "doctor",
    name: "Joseph",
    specialty: "Specialist",
  },
];

let Appts = [
  {
    id: 1,
    patientId: 1,
    doctorId: 3,
    date: "2024-01-15",
    time: "10:00",
    status: "completed",
    sickness: "Common cold",
    prescription: "Paracetamol 500mg, 3 times a day for 5 days",
  },
  {
    id: 2,
    patientId: 1,
    doctorId: 3,
    date: "2026-06-20",
    time: "14:30",
    status: "scheduled",
    sickness: "",
    prescription: "",
  },
];

// log of every change made
let auditLog = [];
let nextUserId = 4;

let nextApptId = 3;
let currentUser = null;

// helper - find user by id
function findUserById(id) {
  return users.find((u) => u.id === id);
}

// helper - find appt by id
function findApptById(id) {
  return Appts.find((a) => a.id === id);
}

// helper - get today as YYYY-MM-DD
function getToday() {
  return new Date().toISOString().split("T")[0];
}

// helper - add entry to audit log
function logChange(action, details) {
  auditLog.push({
    timestamp: new Date().toLocaleString(),
    user: currentUser ? currentUser.name : "Guest",
    role: currentUser ? currentUser.role : "none",
    action: action,
    details: details,
  });
}

module.exports = {
  // 1. login
  login(username, password) {
    const user = users.find(
      (u) => u.username === username && u.password === password,
    );
    if (!user) {
      return { success: false, message: "Invalid username or password." };
    }
    currentUser = user;
    logChange("LOGIN", `${user.name} logged in.`);
    return {
      success: true,
      message: `Welcome, ${user.name}! You are logged in as ${user.role}.`,
      user: { id: user.id, name: user.name, role: user.role },
    };
  },

  // 2. reg (new patient)
  async register(username, password, name, contact) {
    // check pw length
    if (password.length < 6) {
      throw new Error("password too short");
    }
    // prevent duplicate usernames
    if (users.find((u) => u.username === username)) {
      throw new Error(`Username "${username}" is already taken.`);
    }
    const newUser = {
      id: nextUserId++,
      username: username,
      password: password,
      role: "patient",
      name: name,
      contact: contact,
      immunisations: [],
    };
    users.push(newUser);
    logChange("REGISTER", `New pt registered: ${name} (ID ${newUser.id}).`);
    return `Registration successful! Welcome ${name}. Your user ID is ${newUser.id}.`;
  },

  // list all doctors
  listDoctors() {
    const docs = users
      .filter((u) => u.role === "doctor")
      .map((d) => ({ id: d.id, name: d.name, specialty: d.specialty }));
    return { success: true, count: docs.length, doctors: docs };
  },

  // 3. book appts (patient)
  async bookAppt(doctorId, date, time) {
    // date must be in future
    if (date < getToday()) {
      throw new Error("date must be in the future");
    }
    const doctor = findUserById(doctorId);
    // check Dr exists
    if (!doctor || doctor.role !== "doctor") {
      throw new Error("doctor not found");
    }
    const newAppt = {
      id: nextApptId++,
      patientId: currentUser.id,
      doctorId: doctorId,
      date: date,
      time: time,
      status: "scheduled",
      sickness: "",
      prescription: "",
    };
    Appts.push(newAppt);
    logChange(
      "BOOK_APPT",
      `Appt ${newAppt.id} booked with ${doctor.name} on ${date} ${time}.`,
    );
    return `Appt booked with ${doctor.name} on ${date} at ${time}. Appt ID: ${newAppt.id}.`;
  },

  // 4. see previous appt (patient)
  viewPreviousAppts() {
    const previous = Appts.filter(
      (a) => a.patientId === currentUser.id && a.status === "completed",
    ).map((a) => {
      const doctor = findUserById(a.doctorId);
      return {
        ApptId: a.id,
        doctor: doctor.name,
        date: a.date,
        time: a.time,
        sickness: a.sickness,
        prescription: a.prescription,
      };
    });
    return { success: true, count: previous.length, Appts: previous };
  },

  // 5. view imm record (patient)
  viewImmunisationRecords() {
    return {
      success: true,
      patient: currentUser.name,
      count: currentUser.immunisations.length,
      immunisations: currentUser.immunisations,
    };
  },

  // list pt's own scheduled appts
  listMyScheduledAppts() {
    const mine = Appts.filter(
      (a) => a.patientId === currentUser.id && a.status === "scheduled",
    ).map((a) => {
      const doctor = findUserById(a.doctorId);
      return {
        ApptId: a.id,
        doctor: doctor.name,
        date: a.date,
        time: a.time,
      };
    });
    return { success: true, count: mine.length, appts: mine };
  },

  // 6. Resch appt
  async rescheduleAppt(ApptId, newDate, newTime) {
    // new date must be in future
    if (newDate < getToday()) {
      throw new Error("date must be in the future");
    }
    const appt = findApptById(ApptId);
    // check appt exists
    if (!appt) {
      throw new Error("appt not found");
    }
    const oldDate = appt.date;
    const oldTime = appt.time;
    appt.date = newDate;
    appt.time = newTime;
    logChange(
      "RESCHEDULE",
      `Appt ${ApptId}: ${oldDate} ${oldTime} -> ${newDate} ${newTime}.`,
    );
    return `Appt ${ApptId} rescheduled from ${oldDate} ${oldTime} to ${newDate} ${newTime}.`;
  },

  // list all scheduled appts
  listScheduledAppts() {
    const sched = Appts.filter((a) => a.status === "scheduled").map((a) => {
      const patient = findUserById(a.patientId);
      const doctor = findUserById(a.doctorId);
      return {
        ApptId: a.id,
        patient: patient.name,
        doctor: doctor.name,
        date: a.date,
        time: a.time,
      };
    });
    return { success: true, count: sched.length, appts: sched };
  },

  // 7. check pt in (admin)
  async checkPatientIn(ApptId, sickness) {
    const appt = findApptById(ApptId);
    if (!appt) {
      throw new Error("appt not found");
    }
    appt.status = "checked-in";
    appt.sickness = sickness;
    const patient = findUserById(appt.patientId);
    logChange(
      "CHECK_IN",
      `Appt ${ApptId}: ${patient.name} checked in. Complaint: "${sickness}".`,
    );
    return `Patient ${patient.name} checked in for Appt ${ApptId}. Sickness recorded: "${sickness}".`;
  },

  // 8. Upd Pt (admin)
  async updatePatient(patientId, updates) {
    const patient = findUserById(patientId);
    if (!patient) {
      throw new Error("patient not found");
    }
    // track what changed for the log
    const changes = [];
    if (updates.name) {
      changes.push(`name: ${patient.name} -> ${updates.name}`);
      patient.name = updates.name;
    }
    if (updates.contact) {
      changes.push(`contact: ${patient.contact} -> ${updates.contact}`);
      patient.contact = updates.contact;
    }
    logChange("UPDATE_PT", `Patient ${patientId}: ${changes.join("; ")}`);
    return `Patient ${patient.name} updated.`;
  },

  // list Dr's own checkedin appts
  listMyCheckedInAppts() {
    const mine = Appts.filter(
      (a) => a.doctorId === currentUser.id && a.status === "checked-in",
    ).map((a) => {
      const patient = findUserById(a.patientId);
      return {
        ApptId: a.id,
        patient: patient.name,
        date: a.date,
        time: a.time,
        sickness: a.sickness,
      };
    });
    return { success: true, count: mine.length, appts: mine };
  },

  // 9. Upd sick (doctor)
  async updateSickness(ApptId, sickness) {
    const appt = findApptById(ApptId);
    if (!appt) {
      throw new Error("appt not found");
    }
    const oldSickness = appt.sickness;
    appt.sickness = sickness;
    logChange(
      "UPDATE_SICK",
      `Appt ${ApptId}: "${oldSickness}" -> "${sickness}".`,
    );
    return `Sickness updated for Appt ${ApptId}: "${sickness}".`;
  },

  // 10. give meds (doctor)
  async prescribeMedicine(ApptId, prescription) {
    const appt = findApptById(ApptId);
    if (!appt) {
      throw new Error("appt not found");
    }
    appt.prescription = prescription;
    appt.status = "completed";
    logChange(
      "PRESCRIBE",
      `Appt ${ApptId}: gave "${prescription}". Status -> completed.`,
    );
    return `Prescription recorded for Appt ${ApptId}. Appt marked as completed.`;
  },

  // 11. view audit log (admin)
  viewAuditLog() {
    return {
      success: true,
      count: auditLog.length,
      log: auditLog,
    };
  },

  logout() {
    const name = currentUser.name;
    logChange("LOGOUT", `${name} logged out.`);
    currentUser = null;
    return `${name} has been logged out.`;
  },
};
