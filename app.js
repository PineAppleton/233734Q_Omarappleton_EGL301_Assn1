const readline = require("readline");
const healthcare = require("./OmarAppleton_L2.js");

//setup IO interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

let session = null;

//promise to make readline work for async await callback
function ask(question) {
  return new Promise(function (resolve) {
    rl.question(question, function (answer) {
      resolve(answer.trim());
    });
  });
}

function displayMenu() {
  console.log("\n=================================================");
  console.log("Healthcare Management System");
  if (session) {
    console.log(`  Logged in as: ${session.name} (${session.role})`);
  } else {
    console.log("  Not logged in");
  }
  console.log("=================================================");

  if (!session) {
    console.log("  1. Login");
    console.log("  2. Register (new patient)");
    console.log("  0. Exit");
  }
  // PT menu.
  else if (session.role === "patient") {
    console.log("  3. Book future Appt");
    console.log("  4. View previous Appts");
    console.log("  5. View immunisation records");
    console.log("  6. Reschedule Appt");
    console.log("  9. Logout");
    console.log("  0. Exit");
  }
  // adm menu.
  else if (session.role === "admin") {
    console.log("  7. Check patient in");
    console.log("  8. Update patient details");
    console.log("  12. View audit log");
    console.log("  9. Logout");
    console.log("  0. Exit");
  }
  // Dr menu.
  else if (session.role === "doctor") {
    console.log("  10. Update sickness/diagnosis");
    console.log("  11. Prescribe medicine");
    console.log("  9. Logout");
    console.log("  0. Exit");
  }
  console.log("=================================================");
}

async function doLogin() {
  const username = await ask("Username: ");
  const password = await ask("Password: ");
  const result = healthcare.login(username, password);
  console.log(result.message);
  if (result.success) {
    session = result.user;
  }
}

async function doRegister() {
  const username = await ask("Choose a username: ");
  const password = await ask("Choose a password (min 6 chars): ");
  const name = await ask("Full name: ");
  const contact = await ask("Contact number: ");
  try {
    const response = await healthcare.register(
      username,
      password,
      name,
      contact,
    );
    console.log(response);
  } catch (error) {
    console.log(error.message);
  }
}

async function doBookAppt() {
  // preview doctors so pt knows their IDs
  const docs = healthcare.listDoctors();
  console.log("\n--- Available Doctors ---");
  docs.doctors.forEach((d) => {
    console.log(`  ID ${d.id}: ${d.name} (${d.specialty})`);
  });
  console.log("");

  const doctorId = parseInt(await ask("Doctor ID: "));
  const date = await ask("Date (YYYY-MM-DD): ");
  const time = await ask("Time (HH:MM): ");
  try {
    const response = await healthcare.bookAppt(doctorId, date, time);
    console.log(response);
  } catch (error) {
    console.log(error.message);
  }
}

function doViewPreviousAppts() {
  const result = healthcare.viewPreviousAppts();
  if (!result.success) {
    console.log(result.message);
    return;
  }
  console.log(`You have ${result.count} previous Appt(s).`);
  console.log(result.Appts);
}

function doViewImmunisations() {
  const result = healthcare.viewImmunisationRecords();
  if (!result.success) {
    console.log(result.message);
    return;
  }
  console.log(
    `Immunisation records for ${result.patient} (${result.count} total):`,
  );
  console.log(result.immunisations);
}

async function doReschedule() {
  // preview pt's own scheduled appts so they know IDs
  const myAppts = healthcare.listMyScheduledAppts();
  console.log("\n--- Your Scheduled Appts ---");
  if (myAppts.count === 0) {
    console.log("  (none)");
    return;
  }
  myAppts.appts.forEach((a) => {
    console.log(`  Appt ${a.ApptId}: ${a.doctor} on ${a.date} ${a.time}`);
  });
  console.log("");

  const apptId = parseInt(await ask("Appt ID: "));
  const newDate = await ask("New date (YYYY-MM-DD): ");
  const newTime = await ask("New time (HH:MM): ");
  try {
    const response = await healthcare.rescheduleAppt(apptId, newDate, newTime);
    console.log(response);
  } catch (error) {
    console.log(error.message);
  }
}

async function doCheckIn() {
  // preview all scheduled appts so adm knows IDs
  const sched = healthcare.listScheduledAppts();
  console.log("\n--- Scheduled Appts ---");
  if (sched.count === 0) {
    console.log("  (none)");
    return;
  }
  sched.appts.forEach((a) => {
    console.log(
      `  Appt ${a.ApptId}: ${a.patient} with ${a.doctor} on ${a.date} ${a.time}`,
    );
  });
  console.log("");

  const apptId = parseInt(await ask("Appt ID: "));
  const sickness = await ask("Sickness / chief complaint: ");
  try {
    const response = await healthcare.checkPatientIn(apptId, sickness);
    console.log(response);
  } catch (error) {
    console.log(error.message);
  }
}

async function doUpdatePatient() {
  const patientId = parseInt(await ask("Patient ID: "));
  const newName = await ask("New name (leave blank to keep): ");
  const newContact = await ask("New contact (leave blank to keep): ");

  // incl fields the user ntrd.
  const updates = {};
  if (newName) updates.name = newName;
  if (newContact) updates.contact = newContact;

  try {
    const response = await healthcare.updatePatient(patientId, updates);
    console.log(response);
  } catch (error) {
    console.log(error.message);
  }
}

async function doUpdateSickness() {
  // preview Dr's checked-in appts so they know IDs
  const mine = healthcare.listMyCheckedInAppts();
  console.log("\n--- Your Checked-In Appts ---");
  if (mine.count === 0) {
    console.log("  (none - admin must check in pt first)");
    return;
  }
  mine.appts.forEach((a) => {
    console.log(
      `  Appt ${a.ApptId}: ${a.patient} on ${a.date} ${a.time} - "${a.sickness}"`,
    );
  });
  console.log("");

  const apptId = parseInt(await ask("Appt ID: "));
  const sickness = await ask("Diagnosis: ");
  try {
    const response = await healthcare.updateSickness(apptId, sickness);
    console.log(response);
  } catch (error) {
    console.log(error.message);
  }
}

async function doPrescribe() {
  // preview Dr's checked-in appts so they know IDs
  const mine = healthcare.listMyCheckedInAppts();
  console.log("\n--- Your Checked-In Appts ---");
  if (mine.count === 0) {
    console.log("  (none - admin must check in pt first)");
    return;
  }
  mine.appts.forEach((a) => {
    console.log(
      `  Appt ${a.ApptId}: ${a.patient} on ${a.date} ${a.time} - "${a.sickness}"`,
    );
  });
  console.log("");

  const apptId = parseInt(await ask("Appt ID: "));
  const prescription = await ask("Prescription: ");
  try {
    const response = await healthcare.prescribeMedicine(apptId, prescription);
    console.log(response);
  } catch (error) {
    console.log(error.message);
  }
}

// show all changes made
function doViewAuditLog() {
  const result = healthcare.viewAuditLog();
  console.log(`\n--- AUDIT LOG (${result.count} entries) ---`);
  if (result.count === 0) {
    console.log("No changes recorded yet.");
    return;
  }
  // 1 entry per line
  result.log.forEach((entry, i) => {
    console.log(
      `${i + 1}. [${entry.timestamp}] ${entry.user} (${entry.role}) - ${entry.action}: ${entry.details}`,
    );
  });
}

function doLogout() {
  const response = healthcare.logout();
  console.log(response);
  session = null;
}

//main menu
async function main() {
  console.log("\nWelcome to the Healthcare Management System!");
  console.log("Sample logins for testing:");
  console.log("  Patient: omar123  / pass123");
  console.log("  Admin:   admin1   / admin123");
  console.log("  Doctor:  doctor1  / doc123");

  let running = true;
  while (running) {
    displayMenu();
    const choice = await ask("Enter your choice: ");
    //compares choice to what menu showes
    switch (choice) {
      case "0":
        running = false;
        break;

      case "1":
        if (session)
          console.log("You are already logged in. Please logout first.");
        else await doLogin();
        break;

      case "2":
        if (session)
          console.log("Please logout before registering a new account.");
        else await doRegister();
        break;

      case "3":
        if (!session || session.role !== "patient")
          console.log("Only patients can book Appts.");
        else await doBookAppt();
        break;

      case "4":
        if (!session || session.role !== "patient")
          console.log("Only patients can view their Appts.");
        else doViewPreviousAppts();
        break;

      case "5":
        if (!session || session.role !== "patient")
          console.log("Only patients can view immunisation records.");
        else doViewImmunisations();
        break;

      case "6":
        if (!session || session.role !== "patient")
          console.log("Only patients can reschedule Appts.");
        else await doReschedule();
        break;

      case "7":
        if (!session || session.role !== "admin")
          console.log("Only admins can check patients in.");
        else await doCheckIn();
        break;

      case "8":
        if (!session || session.role !== "admin")
          console.log("Only admins can update patient details.");
        else await doUpdatePatient();
        break;

      case "9":
        if (!session) console.log("You are not logged in.");
        else doLogout();
        break;

      case "10":
        if (!session || session.role !== "doctor")
          console.log("Only doctors can update sickness.");
        else await doUpdateSickness();
        break;

      case "11":
        if (!session || session.role !== "doctor")
          console.log("Only doctors can prescribe medicine.");
        else await doPrescribe();
        break;

      // adm only - audit log
      case "12":
        if (!session || session.role !== "admin")
          console.log("Only admins can view audit log.");
        else doViewAuditLog();
        break;

      default:
        console.log("Invalid choice. Please try again.");
    }
  }

  console.log("\nGoodbye!");
  rl.close();
}

main();
