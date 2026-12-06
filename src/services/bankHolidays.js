// services/bankHolidays.js

export async function getBankHolidays(
  region = "england-and-wales"
) {
  const response = await fetch(
    "https://www.gov.uk/bank-holidays.json"
  );

  if (!response.ok) {
    throw new Error(
      "Failed to load bank holidays"
    );
  }

  const data = await response.json();

  return (
    data?.[region]?.events ?? []
  );
}