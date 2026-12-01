export const CLINIC_TIMEZONE = "Asia/Kolkata";

export const getClinicToday = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const getPart = (type) =>
    parts.find((part) => part.type === type).value;

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
};

export const getMaxBookingDate = () => {
  const date = new Date(
    `${getClinicToday()}T00:00:00Z`
  );

  date.setUTCDate(date.getUTCDate() + 30);

  return date.toISOString().slice(0, 10);
};

export const formatClinicDate = (date) => {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: CLINIC_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
};

export const formatClinicTime = (date) => {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: CLINIC_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(date));
};