
import assert from "node:assert/strict";

const API_URL = "http://localhost:5000/api";

const testId = Date.now();

const password = "CareFlowTest2026!";

const createdAppointments = [];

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
// CREATE TEST PATIENT
// ========================================

const createPatient = async (number) => {
  const email =
    `concurrency${number}.${testId}@example.com`;

  const result = await request(
    "/auth/register",
    "POST",
    {
      name: `Concurrency Test Patient ${number}`,
      email,
      password,
    }
  );

  assert.equal(
    result.status,
    201,
    result.data.message
  );

  assert.ok(result.data.token);

  console.log(
    `PASS: Test patient ${number} created`
  );

  return {
    email,
    token: result.data.token,
  };
};

// ========================================
// GET FUTURE CLINIC DATE
// ========================================

const getFutureDate = (days) => {
  const date = new Date(
    Date.now() + days * 86400000
  );

  const parts =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [
      part.type,
      part.value,
    ])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// ========================================
// FIND AVAILABLE SLOTS
// ========================================

const getAvailableSlots = async (
  doctorId,
  date
) => {
  const result = await request(
    `/doctors/${doctorId}/slots?date=${date}`
  );

  assert.equal(
    result.status,
    200,
    result.data.message
  );

  return result.data.slots.filter(
    (slot) => slot.available
  );
};

// ========================================
// BOOK APPOINTMENT
// ========================================

const bookAppointment = async (
  patient,
  doctorId,
  startAt
) => {
  const result = await request(
    "/appointments",
    "POST",
    {
      doctorId,
      startAt,
    },
    patient.token
  );

  if (result.status === 201) {
    createdAppointments.push({
      id: result.data.appointment.id,
      token: patient.token,
    });
  }

  return result;
};

// ========================================
// VERIFY CONCURRENT RESULTS
// ========================================

const verifyResults = (results) => {
  const successful = results.filter(
    (result) => result.status === 201
  );

  const rejected = results.filter(
    (result) => result.status === 409
  );

  assert.equal(
    successful.length,
    1,
    "Exactly one booking must succeed"
  );

  assert.equal(
    rejected.length,
    1,
    "Exactly one booking must be rejected"
  );
};

// ========================================
// RUN CONCURRENCY TESTS
// ========================================

const runTests = async () => {
  console.log(
    "\n========================================"
  );

  console.log(
    "CAREFLOW CONCURRENCY TESTING"
  );

  console.log(
    "========================================\n"
  );

  try {
    // Test 1: Backend health

    const health = await request("/health");

    assert.equal(health.status, 200);

    console.log(
      "PASS: Backend health check"
    );

    // Test 2: Create test patients

    const patient1 = await createPatient(1);
    const patient2 = await createPatient(2);

    // Test 3: Fetch doctors

    const doctorResult =
      await request("/doctors");

    assert.equal(doctorResult.status, 200);

    const doctors =
      doctorResult.data.doctors;

    assert.ok(
      doctors.length >= 2,
      "At least two doctors are required"
    );

    console.log(
      `PASS: ${doctors.length} doctors found`
    );

    // Find two doctors with overlapping
    // available slots on a future date.

    let selected = null;

    for (
      let days = 1;
      days <= 14 && !selected;
      days++
    ) {
      const date = getFutureDate(days);

      const schedules = [];

      for (const doctor of doctors) {
        const slots =
          await getAvailableSlots(
            doctor.id,
            date
          );

        schedules.push({
          doctor,
          slots,
        });
      }

      for (const first of schedules) {
        for (const second of schedules) {
          if (
            first.doctor.id ===
            second.doctor.id
          ) {
            continue;
          }

          for (const slot1 of first.slots) {
            const slot2 =
              second.slots.find(
                (slot) =>
                  new Date(slot.startAt) <
                    new Date(slot1.endAt) &&
                  new Date(slot.endAt) >
                    new Date(slot1.startAt)
              );

            const duplicateTestSlot =
              first.slots.find(
                (slot) =>
                  new Date(slot.endAt) <=
                    Math.min(
                      new Date(slot1.startAt),
                      new Date(slot2?.startAt)
                    ) ||
                  new Date(slot.startAt) >=
                    Math.max(
                      new Date(slot1.endAt),
                      new Date(slot2?.endAt)
                    )
              );

            if (
              slot2 &&
              duplicateTestSlot
            ) {
              selected = {
                date,
                doctor1: first.doctor,
                doctor2: second.doctor,
                slot1,
                slot2,
                duplicateTestSlot,
              };

              break;
            }
          }

          if (selected) break;
        }

        if (selected) break;
      }
    }

    assert.ok(
      selected,
      "No suitable available test slots found"
    );

    console.log(
      `PASS: Test slots found for ${selected.date}`
    );

    // ====================================
    // TEST: SIMULTANEOUS SAME-SLOT BOOKING
    // ====================================

    console.log(
      "\nTEST: Two patients booking the same slot"
    );

    const duplicateResults =
      await Promise.all([
        bookAppointment(
          patient1,
          selected.doctor1.id,
          selected.duplicateTestSlot.startAt
        ),

        bookAppointment(
          patient2,
          selected.doctor1.id,
          selected.duplicateTestSlot.startAt
        ),
      ]);

    console.log(
      "Response statuses:",
      duplicateResults.map(
        (result) => result.status
      )
    );

    verifyResults(duplicateResults);

    console.log(
      "PASS: Duplicate booking prevented"
    );

    // ====================================
    // TEST: OVERLAPPING PATIENT BOOKINGS
    // ====================================

    console.log(
      "\nTEST: Same patient booking overlapping appointments"
    );

    const overlapResults =
      await Promise.all([
        bookAppointment(
          patient1,
          selected.doctor1.id,
          selected.slot1.startAt
        ),

        bookAppointment(
          patient1,
          selected.doctor2.id,
          selected.slot2.startAt
        ),
      ]);

    console.log(
      "Response statuses:",
      overlapResults.map(
        (result) => result.status
      )
    );

    verifyResults(overlapResults);

    console.log(
      "PASS: Overlapping patient booking prevented"
    );

    // ====================================
    // TEST: UNAUTHORIZED STAFF API ACCESS
    // ====================================

    const unauthorized =
      await request(
        "/staff/appointments",
        "GET",
        null,
        patient1.token
      );

    assert.equal(
      unauthorized.status,
      403
    );

    console.log(
      "PASS: Unauthorized staff access prevented"
    );

    console.log(
      "\nALL PRIMARY CONCURRENCY TESTS PASSED"
    );

  } catch (error) {
    console.error(
      "\nTEST FAILED:",
      error.message
    );

    process.exitCode = 1;

  } finally {
    // ====================================
    // CANCEL CREATED TEST APPOINTMENTS
    // ====================================

    console.log(
      "\nCleaning up test bookings..."
    );

    for (
      const appointment of createdAppointments
    ) {
      try {
        const result = await request(
          `/appointments/${appointment.id}/cancel`,
          "PATCH",
          null,
          appointment.token
        );

        if (result.status === 200) {
          console.log(
            `Cancelled: ${appointment.id}`
          );
        } else {
          console.warn(
            `Cleanup failed: ${appointment.id}`,
            result.data.message
          );

          process.exitCode = 1;
        }

      } catch (error) {
        console.warn(
          "Cleanup error:",
          error.message
        );

        process.exitCode = 1;
      }
    }

    console.log(
      "\nTesting finished."
    );
  }
};

runTests();
