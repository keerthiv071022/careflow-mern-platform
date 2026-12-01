
import assert from "node:assert/strict";
import dotenv from "dotenv";

dotenv.config();

const API_URL = "http://localhost:5000/api";

const STAFF_EMAIL = "staff@careflow.demo";

const STAFF_PASSWORD =
  process.env.SEED_STAFF_PASSWORD;

const testId = Date.now();

// ========================================
// API REQUEST HELPER
// ========================================

const request = async (
  endpoint,
  method = "GET",
  body = null,
  token = null
) => {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_URL}${endpoint}`,
    {
      method,

      headers,

      body: body
        ? JSON.stringify(body)
        : undefined,

      signal: AbortSignal.timeout(60000),
    }
  );

  const data = await response.json();

  return {
    status: response.status,
    data,
  };
};

// ========================================
// GET TODAY'S CLINIC DATE
// ========================================

const getClinicToday = () => {
  const parts =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [
      part.type,
      part.value,
    ])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// ========================================
// STAFF LOGIN
// ========================================

const loginStaff = async () => {
  assert.ok(
    STAFF_PASSWORD,
    "SEED_STAFF_PASSWORD is missing from .env"
  );

  const result = await request(
    "/auth/login",
    "POST",
    {
      email: STAFF_EMAIL,
      password: STAFF_PASSWORD,
    }
  );

  assert.equal(
    result.status,
    200,
    result.data.message
  );

  assert.equal(
    result.data.user.role,
    "staff"
  );

  console.log(
    "PASS: Staff login successful"
  );

  return result.data.token;
};

// ========================================
// GET DOCTOR QUEUE
// ========================================

const getQueue = async (
  doctorId,
  date,
  token
) => {
  const result = await request(
    `/queues/${doctorId}?date=${date}`,
    "GET",
    null,
    token
  );

  assert.equal(
    result.status,
    200,
    result.data.message
  );

  return result.data;
};

// ========================================
// REGISTER WALK-IN PATIENT
// ========================================

const registerWalkIn = async (
  doctorId,
  number,
  token
) => {
  const result = await request(
    "/staff/walk-ins",
    "POST",
    {
      patientName:
        `Queue Test ${number} ${testId}`,

      phone: "",

      doctorId,
    },
    token
  );

  assert.equal(
    result.status,
    201,
    result.data.message
  );

  assert.equal(
    result.data.appointment.status,
    "booked"
  );

  assert.equal(
    result.data.appointment.tokenNumber,
    null
  );

  console.log(
    `PASS: Walk-in patient ${number} registered`
  );

  console.log(
    "Appointment ID:",
    result.data.appointment.id
  );

  return result.data.appointment;
};

// ========================================
// CHECK IN PATIENT
// ========================================

const checkIn = async (
  appointmentId,
  token
) => {
  return request(
    `/appointments/${appointmentId}/check-in`,
    "PATCH",
    null,
    token
  );
};

// ========================================
// START NEXT CONSULTATION
// ========================================

const startNext = async (
  doctorId,
  date,
  token
) => {
  return request(
    `/queues/${doctorId}/start-next`,
    "POST",
    {
      date,
    },
    token
  );
};

// ========================================
// COMPLETE CONSULTATION
// ========================================

const completeAppointment = async (
  appointmentId,
  token
) => {
  return request(
    `/appointments/${appointmentId}/complete`,
    "PATCH",
    null,
    token
  );
};

// ========================================
// RUN AUTOMATED TESTS
// ========================================

const runTests = async () => {
  console.log(
    "\n========================================"
  );

  console.log(
    "CAREFLOW QUEUE CONCURRENCY TESTING"
  );

  console.log(
    "========================================\n"
  );

  try {
    const token = await loginStaff();

    const date = getClinicToday();

    console.log("Clinic date:", date);

    // ====================================
    // FIND SUITABLE TEST DOCTOR
    // ====================================

    const doctorResult =
      await request("/doctors");

    assert.equal(
      doctorResult.status,
      200
    );

    const doctors =
      doctorResult.data.doctors;

    const staffResult = await request(
      `/staff/appointments?date=${date}`,
      "GET",
      null,
      token
    );

    assert.equal(
      staffResult.status,
      200
    );

    let selectedDoctor = null;
    let initialQueue = null;

    for (const doctor of doctors) {
      const queue = await getQueue(
        doctor.id,
        date,
        token
      );

      const activeAppointments =
        staffResult.data.appointments.filter(
          (appointment) =>
            appointment.doctor?.id === doctor.id &&
            [
              "booked",
              "checked_in",
              "in_consultation",
            ].includes(appointment.status)
        );

      // Avoid disturbing existing patients.

      if (
        queue.stats.waiting !== 0 ||
        queue.stats.inConsultation !== 0 ||
        activeAppointments.length !== 0
      ) {
        continue;
      }

      const slotResult = await request(
        `/doctors/${doctor.id}/slots?date=${date}`
      );

      if (
        slotResult.status === 200 &&
        slotResult.data.slots.some(
          (slot) => slot.available
        )
      ) {
        selectedDoctor = doctor;
        initialQueue = queue;
        break;
      }
    }

    assert.ok(
      selectedDoctor,
      "No suitable doctor with an empty active queue and available slots found"
    );

    const doctorId = selectedDoctor.id;

    console.log(
      "PASS: Test doctor selected:",
      selectedDoctor.name
    );

    // ====================================
    // REGISTER TWO WALK-IN PATIENTS
    // ====================================

    const patient1 = await registerWalkIn(
      doctorId,
      1,
      token
    );

    const patient2 = await registerWalkIn(
      doctorId,
      2,
      token
    );

    // ====================================
    // SIMULTANEOUS CHECK-IN
    // ====================================

    console.log(
      "\nTEST: Simultaneous patient check-in"
    );

    const checkInResults =
      await Promise.all([
        checkIn(patient1.id, token),
        checkIn(patient2.id, token),
      ]);

    console.log(
      "Response statuses:",
      checkInResults.map(
        (result) => result.status
      )
    );

    // Retry once if daily queue initialization
    // caused a transaction conflict.

    for (
      let i = 0;
      i < checkInResults.length;
      i++
    ) {
      if (checkInResults[i].status === 409) {
        console.log(
          "Retrying conflicting check-in..."
        );

        checkInResults[i] = await checkIn(
          i === 0
            ? patient1.id
            : patient2.id,
          token
        );
      }
    }

    for (const result of checkInResults) {
      assert.equal(
        result.status,
        200,
        result.data.message
      );
    }

    const token1 =
      checkInResults[0].data.appointment
        .tokenNumber;

    const token2 =
      checkInResults[1].data.appointment
        .tokenNumber;

    assert.ok(
      Number.isInteger(token1)
    );

    assert.ok(
      Number.isInteger(token2)
    );

    assert.ok(token1 > 0);
    assert.ok(token2 > 0);

    assert.notEqual(
      token1,
      token2,
      "Duplicate queue tokens detected"
    );

    assert.equal(
      Math.abs(token1 - token2),
      1,
      "Queue tokens must be sequential"
    );

    console.log(
      "Generated tokens:",
      token1,
      token2
    );

    console.log(
      "PASS: Unique sequential tokens generated"
    );

    // ====================================
    // REPEATED CHECK-IN
    // ====================================

    console.log(
      "\nTEST: Repeated patient check-in"
    );

    const repeatedCheckIn =
      await Promise.all([
        checkIn(patient1.id, token),
        checkIn(patient1.id, token),
      ]);

    for (const result of repeatedCheckIn) {
      assert.equal(
        result.status,
        200,
        result.data.message
      );

      assert.equal(
        result.data.appointment.tokenNumber,
        token1
      );
    }

    const queueAfterCheckIn =
      await getQueue(
        doctorId,
        date,
        token
      );

    assert.equal(
      queueAfterCheckIn.stats.totalIssued,
      initialQueue.stats.totalIssued + 2
    );

    assert.equal(
      queueAfterCheckIn.stats.waiting,
      2
    );

    console.log(
      "PASS: Repeated check-in retained original token"
    );

    // ====================================
    // SIMULTANEOUS START-NEXT REQUESTS
    // ====================================

    console.log(
      "\nTEST: Simultaneous consultation requests"
    );

    const startResults =
      await Promise.all([
        startNext(
          doctorId,
          date,
          token
        ),

        startNext(
          doctorId,
          date,
          token
        ),
      ]);

    console.log(
      "Response statuses:",
      startResults.map(
        (result) => result.status
      )
    );

    const successfulStarts =
      startResults.filter(
        (result) => result.status === 200
      );

    const rejectedStarts =
      startResults.filter(
        (result) => result.status === 409
      );

    assert.equal(
      successfulStarts.length,
      1,
      "Exactly one consultation must start"
    );

    assert.equal(
      rejectedStarts.length,
      1,
      "Conflicting consultation must be rejected"
    );

    const activeAppointment =
      successfulStarts[0].data.appointment;

    assert.equal(
      activeAppointment.tokenNumber,
      Math.min(token1, token2)
    );

    const activeQueue = await getQueue(
      doctorId,
      date,
      token
    );

    assert.equal(
      activeQueue.stats.inConsultation,
      1
    );

    assert.equal(
      activeQueue.stats.waiting,
      1
    );

    assert.equal(
      activeQueue.currentServingToken,
      activeAppointment.tokenNumber
    );

    console.log(
      "PASS: Only one consultation started"
    );

    console.log(
      "PASS: Lowest waiting token selected"
    );

    // ====================================
    // REPEATED CONSULTATION COMPLETION
    // ====================================

    console.log(
      "\nTEST: Repeated consultation completion"
    );

    const completionResults =
      await Promise.all([
        completeAppointment(
          activeAppointment.id,
          token
        ),

        completeAppointment(
          activeAppointment.id,
          token
        ),
      ]);

    for (const result of completionResults) {
      assert.equal(
        result.status,
        200,
        result.data.message
      );

      assert.equal(
        result.data.appointment.status,
        "completed"
      );
    }

    assert.equal(
      completionResults[0].data.appointment
        .completedAt,

      completionResults[1].data.appointment
        .completedAt
    );

    console.log(
      "PASS: Repeated completion handled safely"
    );

    // ====================================
    // START REMAINING PATIENT
    // ====================================

    const nextResult = await startNext(
      doctorId,
      date,
      token
    );

    assert.equal(
      nextResult.status,
      200,
      nextResult.data.message
    );

    assert.equal(
      nextResult.data.appointment.tokenNumber,
      Math.max(token1, token2)
    );

    console.log(
      "PASS: Next patient selected correctly"
    );

    // Complete remaining test patient

    const finalCompletion =
      await completeAppointment(
        nextResult.data.appointment.id,
        token
      );

    assert.equal(
      finalCompletion.status,
      200,
      finalCompletion.data.message
    );

    // ====================================
    // VERIFY FINAL QUEUE STATE
    // ====================================

    const finalQueue = await getQueue(
      doctorId,
      date,
      token
    );

    assert.equal(
      finalQueue.stats.waiting,
      0
    );

    assert.equal(
      finalQueue.stats.inConsultation,
      0
    );

    assert.equal(
      finalQueue.currentServingToken,
      null
    );

    assert.equal(
      finalQueue.stats.completed,
      initialQueue.stats.completed + 2
    );

    assert.equal(
      finalQueue.stats.totalIssued,
      initialQueue.stats.totalIssued + 2
    );

    console.log(
      "PASS: Final queue state is correct"
    );

    // ====================================
    // VERIFY EMPTY QUEUE PROTECTION
    // ====================================

    const emptyQueueResult =
      await startNext(
        doctorId,
        date,
        token
      );

    assert.equal(
      emptyQueueResult.status,
      409
    );

    console.log(
      "PASS: Empty queue protection"
    );

    console.log(
      "\n========================================"
    );

    console.log(
      "ALL QUEUE CONCURRENCY TESTS PASSED"
    );

    console.log(
      "========================================\n"
    );

  } catch (error) {
    console.error(
      "\nTEST FAILED:",
      error.message
    );

    console.error(
      "Review any created test patients in the staff dashboard."
    );

    process.exitCode = 1;
  }
};

runTests();
