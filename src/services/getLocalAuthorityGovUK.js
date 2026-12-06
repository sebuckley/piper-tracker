export async function getLocalAuthority(
  postcode
) {
  if (!postcode?.trim()) {
    return null;
  }

  try {
    const response =
      await fetch(
        `https://www.gov.uk/api/local-authority?postcode=${encodeURIComponent(
          postcode
        )}`
      );

    if (!response.ok) {
      return null;
    }

    const data =
      await response.json();

    return data?.local_authority
      ?.name || null;
  } catch (error) {
    console.error(
      "Local authority lookup failed",
      error
    );

    return null;
  }
}