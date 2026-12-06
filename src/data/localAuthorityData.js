export const AUTHORITY_DATA = {
  Doncaster: {
    councilName: "City of Doncaster Council",
    schoolHolidayUrl:
      "https://www.doncaster.gov.uk/services/schools/school-holidays-and-term-dates"
  },

  Rotherham: {
    councilName:
      "Rotherham Metropolitan Borough Council",
    schoolHolidayUrl:
      "https://www.rotherham.gov.uk/schools-education/school-term-dates"
  },

  Sheffield: {
    councilName:
      "Sheffield City Council",
    schoolHolidayUrl:
      "https://www.sheffield.gov.uk/schools-childcare/school-term-dates"
  },

  Barnsley: {
    councilName:
      "Barnsley Metropolitan Borough Council",
    schoolHolidayUrl:
      "https://www.barnsley.gov.uk/services/schools-and-education/school-holidays/"
  }
};

export function getAuthorityData(
  authority
) {
  return (
    AUTHORITY_DATA[authority] || {
      councilName: authority,

      schoolHolidayUrl:
        `https://www.google.com/search?q=${encodeURIComponent(
          `${authority} school term dates`
        )}`
    }
  );
}