export async function getLocalAuthority(
  postcode
) {
  if (!postcode?.trim()) {
    return null;
  }

  try {
    const cleaned =
      postcode.replace(/\s+/g, "");

    const response =
      await fetch(
        `https://api.postcodes.io/postcodes/${cleaned}`
      );

    if (!response.ok) {
      return null;
    }

    const data =
      await response.json();

    return (
      data?.result
        ?.admin_district || null
    );
  } catch (error) {
    console.error(
      "Failed to lookup authority",
      error
    );

    return null;
  }
}